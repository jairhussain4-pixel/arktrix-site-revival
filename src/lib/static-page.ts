import trackingScript from "./funnel-tracking.js?raw";
import { metaAutomationScript } from "./meta-automation";

/** Every recovered page shares attribution persistence before vendor scripts run. */
export function htmlResponse(html: string): Response {
  // Only suppress Meta measurement; content, UTMs and checkout remain identical.
  const guardedHtml = html
    .replaceAll("if(!productionHost){", "if(!productionHost||window.__metaAutomation){")
    // InitiateCheckout requires a genuine human tap/click just before it.
    .replaceAll("window.__metaTrack=function(n,p){", "window.__metaTrack=function(n,p){if(window.__metaAllow&&!window.__metaAllow(n))return;")
    // PageView counts only once the page is actually visible (no prefetch/background tabs).
    .replaceAll("window.__metaTrack('PageView');", "(window.__metaWhenVisible||function(f){f()})(function(){window.__metaTrack('PageView')});");
  const trackedHtml = guardedHtml.replace(/<head(?:\s[^>]*)?>/i, (head) => `${head}<style data-funnel-overscroll>html,body{overscroll-behavior-y:contain}</style><script data-meta-automation>${metaAutomationScript}</script><script data-funnel-tracking>${trackingScript}</script>`);
  return new Response(trackedHtml, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
