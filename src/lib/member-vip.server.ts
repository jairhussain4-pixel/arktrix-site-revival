import { z } from "zod";
import { verifyMember, normalizeEmail } from "./member-session.server";
import { OFFER4_VIP_PLANS, VIP_WHOP_PLANS } from "./whop";
import { PROSPERER_UPSELL_PLANS } from "./prosperer/config";

const paymentSchema = z.object({
  customer_email: z.string().nullish(),
  variant_id: z.string().nullish(),
  line_items: z.array(z.object({ variant_id: z.string().nullish() })).nullish(),
  status: z.string().nullable(),
  substatus: z.string(),
});
const pageSchema = z.object({
  data: z.array(paymentSchema),
  page_info: z.object({ end_cursor: z.string().nullish() }),
});

/** Read-only purchase confirmation. Browser progress can never grant VIP status. */
export async function confirmedMemberVip(token: string): Promise<{ purchased: boolean }> {
  const email = await verifyMember(token);
  if (!email) throw new Error("Unauthorized");
  const key = process.env["WHOP_API_KEY"];
  if (!key) throw new Error("Purchase verification unavailable");
  const plans = [...Object.values(VIP_WHOP_PLANS).map(({ plan }) => plan), ...Object.values(OFFER4_VIP_PLANS), PROSPERER_UPSELL_PLANS["vip-147"].planId, PROSPERER_UPSELL_PLANS["vip-197"].planId, PROSPERER_UPSELL_PLANS["vip-297"].planId];
  const query = new URLSearchParams({ query: email, first: "100" });
  for (const plan of plans) query.append("plan_ids[]", plan);
  // Bound work per request; incomplete history is unknown, never a false negative.
  for (let page = 0; page < 5; page++) {
    const response = await fetch(`https://api.whop.com/api/v1/payments?${query}`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error("Purchase verification unavailable");
    const result = pageSchema.parse(await response.json());
    const purchased = result.data.some((payment) =>
      payment.customer_email != null && normalizeEmail(payment.customer_email) === normalizeEmail(email)
      // Whop v1 exposes plan IDs as variants, including bundled line items.
      && ((payment.variant_id != null && plans.includes(payment.variant_id))
        || payment.line_items?.some((item) => item.variant_id != null && plans.includes(item.variant_id)) === true)
      && payment.status === "paid" && payment.substatus === "succeeded");
    if (purchased) return { purchased: true };
    const cursor = result.page_info.end_cursor;
    if (!cursor) return { purchased: false };
    query.set("after", cursor);
  }
  throw new Error("Purchase verification incomplete");
}