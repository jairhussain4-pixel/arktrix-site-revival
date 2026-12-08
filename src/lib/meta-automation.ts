/** Measurement-only filter: never use this to hide pages or block checkout. */
export const META_AUTOMATION_PATTERN = /(?:HeadlessChrome|PhantomJS|Selenium|Playwright|Puppeteer|facebookexternalhit|Facebot|Googlebot|bingbot|DuckDuckBot|Baiduspider|YandexBot|Bytespider|AhrefsBot|SemrushBot|PetalBot)/i;

export function isAutomatedMetaVisitor(userAgent: string | null, webdriver = false): boolean {
  return webdriver || META_AUTOMATION_PATTERN.test(userAgent ?? "");
}

/** Runs before the existing Pixel snippets, retaining their no-op helper behavior. */
export const metaAutomationScript = `window.__metaAutomation = navigator.webdriver === true || ${META_AUTOMATION_PATTERN.toString()}.test(navigator.userAgent || '');`;