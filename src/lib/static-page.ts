import trackingScript from "./funnel-tracking.js?raw";
import { metaAutomationScript } from "./meta-automation";

/** Every recovered page shares attribution persistence before vendor scripts run. */
export function htmlResponse(html: string): Response {
  // Only suppress Meta measurement; content, UTMs and checkout remain identical.
  const guardedHtml = html.replaceAll("if(!productionHost){", "if(!productionHost||window.__metaAutomation){");
  const trackedHtml = guardedHtml.replace(/<head(?:\s[^>]*)?>/i, (head) => `${head}<script data-meta-automation>${metaAutomationScript}</script><script data-funnel-tracking>${trackingScript}</script>`);
  return new Response(trackedHtml, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
