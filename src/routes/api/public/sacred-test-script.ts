import { createFileRoute } from "@tanstack/react-router";
import { SACRED_NEUTRAL_SCRIPT_URL } from "@/lib/sacred-test-delivery";
import { cleanSacredName, generateSacredScriptPdf, possessiveName } from "@/lib/sacred-test-script-pdf";

function scriptHeaders(name: string): Record<string, string> {
  const title = `${possessiveName(name)} Divine Manifestation Script.pdf`;
  const ascii = title.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  return {
    "content-type": "application/pdf",
    "content-disposition": `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(title)}`,
    "cache-control": "public, max-age=86400",
    "x-robots-tag": "noindex, nofollow",
  };
}

/**
 * The Sacred Test: the Divine Manifestation Script as a PDF in the reader's first name.
 * Public by design: it only prints a first name on a prayer text that is the same for everyone.
 * Built here on demand so the payment webhook can answer Whop without generating files.
 */
export const Route = createFileRoute("/api/public/sacred-test-script")({
  server: {
    handlers: {
      HEAD: ({ request }) => {
        const name = cleanSacredName(new URL(request.url).searchParams.get("first_name") ?? "");
        if (!name) return Response.redirect(SACRED_NEUTRAL_SCRIPT_URL, 302);
        return new Response(null, { headers: scriptHeaders(name) });
      },
      GET: async ({ request }) => {
        const name = cleanSacredName(new URL(request.url).searchParams.get("first_name") ?? "");
        if (!name) return Response.redirect(SACRED_NEUTRAL_SCRIPT_URL, 302);
        try {
          const bytes = await generateSacredScriptPdf(name);
          return new Response(bytes as BodyInit, { headers: scriptHeaders(name) });
        } catch (err) {
          console.error("Sacred Test script PDF failed", err);
          return Response.redirect(SACRED_NEUTRAL_SCRIPT_URL, 302);
        }
      },
    },
  },
});
