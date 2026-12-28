import trackingScript from "./sacred-test-tracking.js?raw";
import { metaAutomationScript } from "./meta-automation";

/** Isolated HTML response wrapper for /sacred-test/* pages (mirrors htmlResponse / esHtmlResponse). */
export function sacredHtmlResponse(html: string, method = "GET"): Response {
  const guardedHtml = html
    .replaceAll("if(!productionHost){", "if(!productionHost||window.__metaAutomation){")
    .replaceAll("window.__metaTrack=function(n,p){", "window.__metaTrack=function(n,p){if(window.__metaAllow&&!window.__metaAllow(n))return;")
    .replaceAll("window.__metaTrack('PageView');", "(window.__metaWhenVisible||function(f){f()})(function(){window.__metaTrack('PageView')});");
  const trackedHtml = guardedHtml.replace(
    /<head(?:\s[^>]*)?>/i,
    (head) => `${head}<style data-funnel-overscroll>html,body{overscroll-behavior-y:contain}</style><script data-meta-automation>${metaAutomationScript}</script><script data-funnel-tracking>${trackingScript}</script>`,
  );
  return new Response(method === "HEAD" ? null : trackedHtml, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
