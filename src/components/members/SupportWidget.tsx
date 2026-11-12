import { useEffect } from "react";
import offerHtml from "@/site/offer.html?raw";

/** Mounts the exact same support widget (AI chat + human support) used on /offer. */
export function SupportWidget() {
  useEffect(() => {
    if (document.getElementById("tsw-btn")) return;
    const start = offerHtml.indexOf("<!-- AI Support widget");
    const scriptEnd = offerHtml.indexOf("</script>", offerHtml.indexOf('id="tsw-form"'));
    if (start < 0 || scriptEnd < 0) return;
    const block = offerHtml.slice(start, scriptEnd + "</script>".length);
    const host = document.createElement("div");
    host.id = "tsw-host";
    host.innerHTML = block;
    // innerHTML doesn't run scripts: re-create them so they execute.
    host.querySelectorAll("script").forEach((old) => {
      const s = document.createElement("script");
      s.textContent = old.textContent;
      old.replaceWith(s);
    });
    document.body.appendChild(host);
    return () => host.remove();
  }, []);
  return null;
}
