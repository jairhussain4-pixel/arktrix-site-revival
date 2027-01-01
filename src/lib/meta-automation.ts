/** Measurement-only filter: never use this to hide pages or block checkout. */
export const META_AUTOMATION_PATTERN = /(?:HeadlessChrome|PhantomJS|Selenium|Playwright|Puppeteer|Lighthouse|facebookexternalhit|Facebot|meta-externalagent|AdsBot|Googlebot|Google-InspectionTool|bingbot|DuckDuckBot|Baiduspider|YandexBot|Bytespider|AhrefsBot|SemrushBot|PetalBot|MJ12bot|DotBot|GPTBot|ClaudeBot|CCBot|python-requests|python-urllib|curl\/|Wget|axios\/|node-fetch|Go-http-client|HTTrack|Scrapy)/i;

export function isAutomatedMetaVisitor(userAgent: string | null, webdriver = false): boolean {
  return webdriver || META_AUTOMATION_PATTERN.test(userAgent ?? "");
}

/** Window (ms) during which a genuine tap/click/key press authorizes InitiateCheckout. */
export const META_TRUSTED_INTERACTION_MS = 3000;

/**
 * Runs before the Pixel snippets. Besides flagging automation, it:
 * - records the time of the last genuine (isTrusted) tap/click/key press, so
 *   InitiateCheckout is only sent after a real human interaction;
 * - defers PageView until the page is actually visible (in-app prefetch or
 *   background tabs never count as a view).
 * Every DOM access is guarded so a missing API simply falls back to sending.
 */
export const metaAutomationScript = `(function(){var w=window,n=navigator,d=document;
w.__metaAutomation=n.webdriver===true||${META_AUTOMATION_PATTERN.toString()}.test(n.userAgent||'')||!!(w.callPhantom||w._phantom||w.__nightmare||w.domAutomation||w.domAutomationController);
w.__metaLastTrusted=0;
function mark(e){if(e&&e.isTrusted)w.__metaLastTrusted=Date.now();}
if(d&&d.addEventListener){['pointerdown','touchstart','mousedown','keydown','click'].forEach(function(t){d.addEventListener(t,mark,{capture:true,passive:true});});}
w.__metaAllow=function(name){if(w.__metaAutomation)return false;if(name==='InitiateCheckout')return Date.now()-w.__metaLastTrusted<${META_TRUSTED_INTERACTION_MS};return true;};
w.__metaWhenVisible=function(fn){if(!d||!d.visibilityState||d.visibilityState==='visible'){fn();return;}var done=false;function go(){if(done||d.visibilityState!=='visible')return;done=true;d.removeEventListener('visibilitychange',go);fn();}d.addEventListener('visibilitychange',go);};
})();`;

/**
 * React pages are not served through htmlResponse, so they install the same
 * guard themselves before touching the Pixel.
 */
export function installMetaAutomationGuard(doc: Document = document): void {
  if (doc.querySelector("script[data-meta-automation]")) return;
  const script = doc.createElement("script");
  script.setAttribute("data-meta-automation", "");
  script.text = metaAutomationScript;
  doc.head.appendChild(script);
}
