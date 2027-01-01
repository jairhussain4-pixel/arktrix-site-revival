import { useEffect } from "react";
import offerHtml from "@/site/offer.html?raw";

/** French-only copy of the shared support widget. Offer 1 keeps the English original. */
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
      .replaceAll("Support chat", "Discussion d'assistance")
      .replaceAll("Support · Online now", "Assistance · En ligne")
      .replaceAll('aria-label="Close"', 'aria-label="Fermer"')
      .replaceAll("Talk to a real person", "Parler à une vraie personne")
      .replaceAll("Leave your email and our team will reply personally.", "Laissez votre e-mail et notre équipe vous répondra personnellement.")
      .replaceAll("Your email", "Votre e-mail")
      .replaceAll("What do you need help with?", "Comment pouvons-nous vous aider ?")
      .replaceAll("Your message for our team", "Votre message pour notre équipe")
      .replaceAll("Cancel", "Annuler")
      .replaceAll("Send to team", "Envoyer à l'équipe")
      .replaceAll("How can we help you?", "Comment pouvons-nous vous aider ?")
      .replaceAll('aria-label="Your message"', 'aria-label="Votre message"')
      .replaceAll(">Send<", ">Envoyer<")
      .replaceAll("Hi! 👋 I'm the Time to Prosperity assistant. Tell me what you need and I'll help right away.", "Bonjour ! 👋 Je suis l'assistant Time to Prosperity. Dites-moi ce dont vous avez besoin.")
      .replaceAll("Typing…", "Écrit…")
      .replaceAll("Please enter a valid email.", "Veuillez saisir une adresse e-mail valide.")
      .replaceAll("Please write your message.", "Veuillez écrire votre message.")
      .replaceAll("Sending…", "Envoi…")
      .replaceAll("✅ Thank you! A real person from our team will reply right here in this chat (and by email to ", "✅ Merci ! Une personne de notre équipe vous répondra ici dans cette discussion (et par e-mail à ")
      .replaceAll("). You can keep writing below.", "). Vous pouvez continuer à écrire ci-dessous.")
      .replaceAll("Could not send. Please email support@timetoprosperity.com.", "Envoi impossible. Écrivez à support@timetoprosperity.com.")
      .replaceAll("Could not send. Please try again.", "Envoi impossible. Veuillez réessayer.")
      .replaceAll("Connection error. Please try again or email support@timetoprosperity.com.", "Erreur de connexion. Réessayez ou écrivez à support@timetoprosperity.com.")
      .replaceAll("Connection error. Please try again.", "Erreur de connexion. Veuillez réessayer.")
      .replaceAll("Sorry, please try again or email support@timetoprosperity.com.", "Désolé, réessayez ou écrivez à support@timetoprosperity.com.")
      .replaceAll("'Chat '", "'Discussion '")
      .replaceAll("'Client: '", "'Client : '")
      .replaceAll("'👤 Support: '", "'👤 Assistance : '");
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
