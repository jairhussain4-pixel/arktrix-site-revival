import { useEffect } from "react";
import offer3Html from "@/site/offer-3.html?raw";

/** Monta exatamente o mesmo widget de suporte em português (chat IA + suporte humano) usado em /offer-3. */
export function SupportWidget() {
  useEffect(() => {
    if (document.getElementById("tsw-btn")) return;
    const start = offer3Html.indexOf("<!-- AI Support widget");
    const scriptEnd = offer3Html.indexOf("</script>", offer3Html.indexOf('id="tsw-form"'));
    if (start < 0 || scriptEnd < 0) return;
    const block = offer3Html.slice(start, scriptEnd + "</script>".length);
    const host = document.createElement("div");
    host.id = "tsw-host";
    host.innerHTML = block;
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
