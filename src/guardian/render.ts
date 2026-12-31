import { GUARDIAN_CHECKOUT } from "./checkout";
import { GUARDIAN_VIDEOS, GUARDIAN_VIDEO_DELAYS } from "./videos";

const CHECKOUT_ENTRIES = Object.entries(GUARDIAN_CHECKOUT) as Array<
  [keyof typeof GUARDIAN_CHECKOUT, string]
>;

/**
 * Renders an isolated Guardian HTML page with zero shared layout, pixels,
 * or third-party tracking scripts. Injects checkout URLs from ./checkout.ts
 * and video URLs / delay timings from ./videos.ts.
 */
export function guardianHtmlResponse(rawHtml: string, method = "GET"): Response {
  let html = rawHtml
    // Video URL placeholders
    .replaceAll("__GUARDIAN_VIDEO_FRONT_A__", GUARDIAN_VIDEOS.FRONT_GUARDIAN)
    .replaceAll("__GUARDIAN_VIDEO_FRONT_B__", GUARDIAN_VIDEOS.FRONT_13_SEALED_WORDS)
    .replaceAll("__GUARDIAN_VIDEO_SHIELD__", GUARDIAN_VIDEOS.UPSELL_SHIELD)
    .replaceAll("__GUARDIAN_VIDEO_VISION__", GUARDIAN_VIDEOS.UPSELL_VISION)
    .replaceAll("__GUARDIAN_VIDEO_CONNECTION__", GUARDIAN_VIDEOS.UPSELL_CONNECTION)
    // Delayed reveal seconds
    .replaceAll("__GUARDIAN_DELAY_FRONT_A__", String(GUARDIAN_VIDEO_DELAYS.FRONT_GUARDIAN))
    .replaceAll("__GUARDIAN_DELAY_FRONT_B__", String(GUARDIAN_VIDEO_DELAYS.FRONT_13_SEALED_WORDS))
    .replaceAll("__GUARDIAN_DELAY_SHIELD__", String(GUARDIAN_VIDEO_DELAYS.SHIELD))
    .replaceAll("__GUARDIAN_DELAY_VISION__", String(GUARDIAN_VIDEO_DELAYS.VISION))
    .replaceAll("__GUARDIAN_DELAY_CONNECTION__", String(GUARDIAN_VIDEO_DELAYS.CONNECTION))
    .replaceAll("__GUARDIAN_DELAY_UPS1_APPSELL__", String(GUARDIAN_VIDEO_DELAYS.UPS1_APPSELL))
    .replaceAll("__GUARDIAN_DELAY_UPS2_APPSELL__", String(GUARDIAN_VIDEO_DELAYS.UPS2_APPSELL))
    .replaceAll("__GUARDIAN_DELAY_UPS3_APPSELL__", String(GUARDIAN_VIDEO_DELAYS.UPS3_APPSELL));

  // Inject checkout links & members area URL.
  // When a value is a live URL (not starting with "#"), also point accept button href directly to it.
  for (const [key, value] of CHECKOUT_ENTRIES) {
    const token = `#${key}`;
    html = html.replaceAll(`data-checkout="${token}"`, `data-checkout="${value}"`);
    if (!value.startsWith("#")) {
      // Rewrite upsell accept buttons whose data-checkout matched this token so href navigates to Whop
      const acceptHrefPattern = new RegExp(
        `(<a\\b[^>]*data-checkout="${escapeRegExp(value)}"[^>]*?)href="[^"]*"`,
        "gi",
      );
      html = html.replace(acceptHrefPattern, (_m, prefix: string) => `${prefix}href="${value}"`);
      const acceptHrefBeforePattern = new RegExp(
        `(<a\\b[^>]*?)href="[^"]*"([^>]*data-checkout="${escapeRegExp(value)}")`,
        "gi",
      );
      html = html.replace(
        acceptHrefBeforePattern,
        (_m, prefix: string, suffix: string) => `${prefix}href="${value}"${suffix}`,
      );
    }
    html = html.replaceAll(`href="${token}"`, `href="${value}"`);
  }

  return new Response(method === "HEAD" ? null : html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300",
    },
  });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
