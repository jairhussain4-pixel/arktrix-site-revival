<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- TTP_PIXEL_ID in purchase-tracking.ts is the single Pixel source for server sends and the CAPI relay; TRACKING_ENABLED is the kill switch, and the tracking-reset test guards against old Pixel IDs returning.
- Inject shared attribution persistence through htmlResponse and whitelist tracking fields through checkout URLs, metadata and payment returns; this keeps every funnel path consistent without relying on vendor link rewriting.
- Classify shared-company Whop events with paymentSite before side effects, keeping decoding aliases separate from checkout plans; this prevents cross-site delivery and attribution.
- Preserve string-only Meta identifiers in checkout metadata and pass them unhashed to CAPI; settle tracking independently of delivery so email failures cannot suppress attribution.
- Send transactional Brevo email directly to the provider using the manually configured BREVO_API_KEY; it is not a connector connection key, so gateway authentication is invalid. Preserve payloads and idempotency keys when changing transport.
- Keep offer-card contents in a presentation-only catalog in the recovered offer page, with semantic colors in its public theme stylesheet; preserve the existing checkout handlers to avoid changing payment or attribution behavior.
- Apply shared automation detection, the trusted-interaction gate for InitiateCheckout and visible-only PageView only to browser Meta measurement and its relay, never page visibility, navigation or payment webhooks; this cuts non-human signals without suppressing confirmed purchases.
- Pass every Whop checkout configuration's return URL through whopReturnUrl and its metadata through whopMetadata, keeping upsell returns to the validated session token; Whop rejects URLs over 512 and values over 500 characters, which loses the attribution or the sale.
- Keep order-bump file catalogs keyed by stable bump IDs and backed by CDN asset pointers; this delivers only selected packages without coupling files to currency or charge totals.
- Keep each additional offer in its own suffixed routes and recovered pages (quiz-2, offer-2) with its own quiz-state key, checkout link map and asset folder, reusing only the shared tracking head, htmlResponse and the support endpoints (one inbox for every offer); this lets offers share the Pixel and attribution without touching each other's pages, plans or delivery.
- Select a localized offer's delivery (files, email copy, provider tag) by that offer's own plan IDs in its own delivery module, never by amount or currency; this keeps language-specific products from reaching buyers of other offers.
