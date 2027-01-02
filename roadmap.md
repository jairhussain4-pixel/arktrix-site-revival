## Offer 1 resume
- [x] Add welcome-back controls and retain quiz step, offer scroll and video after quick exits.
- [x] Verify browser behavior on desktop/mobile, 571 regression tests and isolation from other offers.
- [ ] Publish the resume change (requires owner publication).

## Current English attribution fix
- [x] Identify the two untracked English sales and reproduce Whop's return URL limit.
- [x] Keep English return URLs short and preserve complete attribution in checkout metadata; prevent fixed-link fallback on both English entry points.
- [x] Verify regression tests, real browser checkouts with long UTMs and code review; no purchases submitted.
- [ ] Publish the correction (requires the owner's publication).
- [ ] Restore historical attribution only with verifiable original UTMs (current request logs redact them).

## Earlier work
- [x] Replace the old browser and server Pixel ID with the supplied ID.
- [x] Replace the CAPI token through the secure secret form.
- [x] Verify Pixel initialization locally without sending test customer data.
- [ ] Confirm new dataset receipt in Meta Events Manager after publishing (requires provider access).
- [x] Replace the UTMify loader on all nine tracked pages with the supplied script.
- [ ] Replace UTMIFY_API_TOKEN (blocked: secure update form was declined).
- [x] Verify the replacement loader and preserved UTM propagation (37 tests; browser checks on quiz, offer and all upsells; offer click preserves UTMs).
- [x] Preserve tracking on every static page, upsell link, Whop checkout URL and post-payment return; exact metadata feeds future Whop attribution, without changing existing orders.
- [x] Run regression tests and verify checkout navigation with real UTM values (96 tests passed; browser verified quiz → offer → checkout, all static-page links and eight real Whop checkout URLs; no purchase submitted).
- [x] Isolate showcase payment events before any side effects; retain visible checkout plans and add hidden-plan decoding aliases.
- [x] Include TTP origin and bounded Meta browser/request identifiers in checkout metadata and unhashed CAPI user data.
- [x] Ensure email failures cannot block payment tracking in Whop or Stripe; 164 tests passed and the running app returned ignored_other_site for all three signed showcase event types. Not published.
- [x] Skip failed-payment recovery when the same buyer already purchased the same product, including successful memberships.
- [x] Make failed-payment recovery copy neutral, with CVC and insufficient-funds tips only when reported.
- [x] Run focused recovery/webhook tests without sending email; 174 tests and TypeScript passed. Not deployed.
- [x] Enrich Purchase/StartTrial CAPI with plan, quantity, external ID and optional billing location.
- [x] Restrict browser Pixel and browser CAPI relay to the two production hostnames, with no-op tracking elsewhere.
- [x] Add regression coverage and run the full test suite and TypeScript check; 224 tests passed and the localhost preview sent no Meta requests. Not published.
- [x] Replace Brevo email transport with direct provider authentication; preserve email content, recipients, idempotency and tracking.
- [x] Shorten all four upsell checkout returns without changing front checkouts; 31 regression tests passed and all four real Whop payment forms opened without purchases.
- [x] Verify direct Brevo transport with simulated deliveries and regression tests; all 102 tests passed and preview build is OK. No live emails or publishing; real delivery awaits publication and a subsequent test.
- [x] Match the offer selection cards to the supplied reference while retaining existing checkout/tracking behavior.
- [x] Verify actual prayer counts, bonus counts and seven-day guarantee; 19 focused tests passed, desktop/mobile cards and all four checkout navigations verified with UTMs and no provider calls.
- [x] Suppress known automation in browser Meta measurement and its relay without changing purchases, pages, UTMs or campaigns.
- [x] Verify automation suppression and normal visitor sends with mocked providers; 66 tests passed, browser verified zero automated events and normal PageView/InitiateCheckout with checkout UTMs preserved. Build OK; not published.
- [x] Require a genuine tap/click for InitiateCheckout, defer PageView until visible, broaden bot signatures and drop non-same-origin relay calls; 150 tests and browser check passed. Not published.

- [x] Link both uploaded order-bump packages to selective Brevo delivery; preserve VIP, front, tracking and all other emails.
- [x] Verify zero/one/two-bump delivery and asset availability without live customer emails or publishing.

- [x] Second offer (Time To Thrive) live in preview at /quiz-2 → /offer-2 with all 39 recovered media files; offer 1 files untouched.
- [x] Create four offer-2 front products in Whop (Starter 2, Core Blessing 2, Abundance Pact 2, Complete Covenant 2) and wire the /offer-2 buttons to /checkout-2 with the same order bumps.
- [x] Clone the three upsell pages for offer 2 (/upsell-2-1 → /upsell-2-2 → /upsell-2-3 → /members) with their own checkout returns; offer-2 buyers get the same deliveries as offer 1.
- [ ] Real purchase on the published site through the offer-2 path to confirm email, UTMify and Meta receipt (needs publishing and a live payment).
- [x] Correct the shared support assistant's payment provider to Whop and add respectful pre-purchase guidance for doubts and budget concerns without changing checkouts.
- [x] Create four dedicated offer-2 upsell products/plans with unchanged prices and Sanctuary trial.
- [x] Wire new upsell plans into offer-2 checkout and shared delivery recognition without changing offer-1 behavior.
- [x] Verify all four real Whop checkout forms, one InitiateCheckout invocation per upsell-page click, simulated delivery and Sanctuary trial/renewal tracking; 233 regression tests passed, no charges or live emails.

- [x] Confirm VIP purchase status securely for the signed-in member without changing checkout, tracking or delivery; read-only Whop API returned 200.
- [x] Show both VIP Blessing links in green with a check and no animation after payment; browser checked purchased (simulated), unpurchased (real read-only lookup) and unavailable states; 245 tests passed.
- [ ] Verify a real VIP buyer on the published site after publication (requires publication and a customer's verified session).
- [x] Correct VIP confirmation for Whop v1 customer_email and variant_id, including line items; Vera's real historical purchase recognized, 247 tests passed and browser states verified without changing offers, checkout, delivery or tracking.

- [x] Third offer (pt-PT) in preview at /quiz-3 → /offer-3 with all 35 recovered images and videos; offers 1 and 2 untouched; 254 tests passed and both pages checked in the browser.
- [x] Show offer 3 prices in euros (27 € / 47 € / 77 € / 100 €) on the cards and in the quiz balance.
- [x] Build /checkout-3 with offer 3's own eight euro plans in Whop (four front, four upsells) and deliver the owner's four Portuguese e-books only to offer 3 buyers.
- [ ] Portuguese privacy, terms, refund and support pages from the uploaded site (offer 3 footer still opens the English ones).
- [x] Clone and translate the three upsell pages at /upsell-pt → /upsell2-pt → /upsell3-pt with independent saved progress and shared attribution, without changing offers 1 or 2.
- [ ] Add the three Portuguese VSL videos (waiting on video files or links; received Markdown scripts only).
- [x] Enable Portuguese upsell payments with dedicated EUR plans (front → /upsell-pt → /upsell2-pt → /upsell3-pt → /members).
- [x] Deliver the owner’s Portuguese 90-Day Plan (including the downsell) and 7 Holy Seals PDFs only to offer 3 buyers, with Portuguese email; keep offers 1 and 2 on English files.
- [ ] Real purchase on the published site through the offer-3 path (needs publishing and a live payment).
- [x] Portugal's paid 7 Seals checkout return and all Portuguese email entry links use /members-pt; 298 tests passed, including simulated payment returns and English-delivery isolation, and the browser verified all three decline steps with UTMs. No real payment, email or publication.
- [x] Verify translated upsell navigation, discount wheel, EUR preparation controls, mobile width and UTM forwarding in the browser; 261 regression tests passed and build OK. No live payment, email or publication.

- [x] Connect Spanish front, upsell and selected bump deliveries with Spanish emails and member audios; preserve other offers.
- [x] Verify Spanish delivery and isolation: 351 tests passed, 23 assets match uploads and six member audios play in the browser; no live email, payment or publishing.

- [ ] Confirm Spanish email arrival and purchase tracking after publication and a real payment (requires publication and a buyer).
