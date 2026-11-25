import trackingScript from "./funnel-tracking.js?raw";

/** Every recovered page shares attribution persistence before vendor scripts run. */
export function htmlResponse(html: string): Response {
  const trackedHtml = html.replace(/<head(?:\s[^>]*)?>/i, (head) => `${head}<script data-funnel-tracking>${trackingScript}</script>`);
  return new Response(trackedHtml, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
