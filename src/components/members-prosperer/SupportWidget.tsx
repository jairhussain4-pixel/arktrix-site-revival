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
    host.innerHTML = block
      .replaceAll("Need help? Chat with us", "Besoin d'aide ? Écrivez-nous")
      .replaceAll("Support · Online now", "Assistance · En ligne")
      .replaceAll("Talk to a real person", "Parler à une vraie personne")
      .replaceAll("Leave your email and our team will reply personally.", "Laissez votre e-mail et notre équipe vous répondra personnellement.")
      .replaceAll("Your email", "Votre e-mail")
      .replaceAll("What do you need help with?", "Comment pouvons-nous vous aider ?")
      .replaceAll("Cancel", "Annuler")
      .replaceAll("Send to team", "Envoyer à l'équipe")
      .replaceAll("How can we help you?", "Comment pouvons-nous vous aider ?")
      .replaceAll(">Send<", ">Envoyer<")
      .replaceAll("Hi! 👋 I'm the Time to Prosperity assistant. Tell me what you need and I'll help right away.", "Bonjour ! 👋 Je suis l'assistant Time to Prosperity. Dites-moi ce dont vous avez besoin.")
      .replaceAll("Typing…", "Écrit…");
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
