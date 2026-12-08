import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { TTP_PIXEL_ID } from "@/lib/purchase-tracking";
import { isAutomatedMetaVisitor } from "@/lib/meta-automation";

/**
 * Meta Conversions API relay.
 * The browser Pixel and this endpoint send the SAME event_name + event_id,
 * so Meta deduplicates them into a single event.
 * Public route: only whitelisted standard events are accepted; no data is returned.
 */
const PIXEL_ID: string = TTP_PIXEL_ID;

const bodySchema = z.object({
  event_name: z.enum(["PageView", "InitiateCheckout"]),
  event_id: z.string().min(8).max(100).regex(/^[A-Za-z0-9_-]+$/),
  event_source_url: z.string().url().max(2000),
  custom_data: z
    .object({
      value: z.number().nonnegative().max(100000).optional(),
      currency: z.string().length(3).optional(),
    })
    .optional(),
});

function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  const match = header.split(/;\s*/).find((c) => c.startsWith(name + "="));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
}

export const Route = createFileRoute("/api/public/meta-capi")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // This relay only measures browser visits/checkouts, never Whop purchases.
        // Browsers mark beacon/fetch origin; anything not sent from our own pages is ignored.
        const fetchSite = request.headers.get("sec-fetch-site");
        if (fetchSite && fetchSite !== "same-origin") {
          return new Response(null, { status: 204 });
        }
        if (isAutomatedMetaVisitor(request.headers.get("user-agent"))) {
          return new Response(null, { status: 204 });
        }
        const token = process.env["META_CAPI_TOKEN"];
        if (!token || !PIXEL_ID) return new Response(null, { status: 204 });

        let parsed;
        try {
          parsed = bodySchema.safeParse(JSON.parse(await request.text()));
        } catch {
          return new Response("Bad request", { status: 400 });
        }
        if (!parsed.success) return new Response("Bad request", { status: 400 });
        const evt = parsed.data;
        const sourceHostname = new URL(evt.event_source_url).hostname;
        if (sourceHostname !== "timetoprosperity.com" && sourceHostname !== "www.timetoprosperity.com") {
          return new Response(null, { status: 204 });
        }

        const cookies = request.headers.get("cookie");
        const ip =
          request.headers.get("cf-connecting-ip") ??
          request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
        let fbc = readCookie(cookies, "_fbc");
        // Build fbc from fbclid if the cookie isn't set yet.
        if (!fbc) {
          try {
            const fbclid = new URL(evt.event_source_url).searchParams.get("fbclid");
            if (fbclid) fbc = `fb.1.${Date.now()}.${fbclid}`;
          } catch {
            /* ignore */
          }
        }

        const payload = {
          data: [
            {
              event_name: evt.event_name,
              event_time: Math.floor(Date.now() / 1000),
              event_id: evt.event_id,
              action_source: "website",
              event_source_url: evt.event_source_url,
              user_data: {
                client_user_agent: request.headers.get("user-agent") ?? undefined,
                client_ip_address: ip ?? undefined,
                fbp: readCookie(cookies, "_fbp"),
                fbc,
              },
              ...(evt.custom_data ? { custom_data: evt.custom_data } : {}),
            },
          ],
          partner_agent: "lovable",
        };

        try {
          const res = await fetch(
            `https://graph.facebook.com/v21.0/${PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            },
          );
          if (!res.ok) console.error("Meta CAPI error", res.status, await res.text());
        } catch (e) {
          console.error("Meta CAPI request failed", e);
        }
        return new Response(null, { status: 204 });
      },
    },
  },
});
