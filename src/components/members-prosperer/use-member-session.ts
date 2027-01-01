import { useCallback, useEffect, useState } from "react";
import { MEMBER_FR_SESSION_KEY, MEMBER_FR_SYNC_KEYS } from "@/lib/member-sync-keys";

export interface MemberSession { email: string; token: string }
type State = { status: "loading" } | { status: "out" } | { status: "in"; session: MemberSession };

function collectLocal(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of MEMBER_FR_SYNC_KEYS) {
    try { const raw = localStorage.getItem(k); if (raw) out[k] = JSON.parse(raw); } catch { /* skip corrupt */ }
  }
  return out;
}

async function push(token: string): Promise<void> {
  await fetch("/api/public/member-sync", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ token, data: collectLocal() }), keepalive: true,
  }).catch(() => undefined);
}

/** Email-only member session + automatic saving of progress to the member's account. */
export function useMemberSession() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(MEMBER_FR_SESSION_KEY);
      const s = raw ? (JSON.parse(raw) as MemberSession) : null;
      if (!s?.token) { setState({ status: "out" }); return; }
      setState({ status: "in", session: s });
      // Sessions issued before email confirmation are no longer valid: check once and ask to sign in again.
      void fetch("/api/public/member-sync", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: s.token, data: collectLocal() }),
      }).then((r) => {
        if (r.status === 401) { localStorage.removeItem(MEMBER_FR_SESSION_KEY); setState({ status: "out" }); }
      }).catch(() => undefined);
    } catch { setState({ status: "out" }); }
  }, []);

  // Save changes (debounced) while signed in.
  useEffect(() => {
    if (state.status !== "in") return;
    const token = state.session.token;
    let t: ReturnType<typeof setTimeout> | undefined;
    const onChange = () => { clearTimeout(t); t = setTimeout(() => void push(token), 1500); };
    window.addEventListener("ttp-local", onChange);
    return () => { window.removeEventListener("ttp-local", onChange); clearTimeout(t); };
  }, [state]);

  /** Signs in with the email only. Returns an error message or null. */
  const login = useCallback(async (email: string): Promise<string | null> => {
    const res = await fetch("/api/public/member-login", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }),
    }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { email?: string; token?: string; data?: Record<string, unknown>; error?: string } | null;
    if (!res?.ok || !json?.token || !json.email) {
      const raw = json?.error ?? "";
      if (raw === "Please enter a valid email.") return "Veuillez saisir une adresse e-mail valide.";
      if (raw === "Try again.") return "Veuillez réessayer.";
      return raw && /[àâäéèêëïîôùûüç]/i.test(raw) ? raw : "Connexion impossible. Veuillez réessayer.";
    }
    const saved = json.data ?? {};
    const hasOffer4Data = MEMBER_FR_SYNC_KEYS.some((k) => k in saved);
    if (hasOffer4Data) {
      // Le compte a déjà une progression de cette offre: load only those keys on this device.
      for (const k of MEMBER_FR_SYNC_KEYS) {
        if (k in saved) localStorage.setItem(k, JSON.stringify(saved[k]));
        else localStorage.removeItem(k);
      }
    } else {
      await push(json.token); // première connexion à cette offre: keep what this device already has
    }
    const session = { email: json.email, token: json.token };
    localStorage.setItem(MEMBER_FR_SESSION_KEY, JSON.stringify(session));
    setState({ status: "in", session });
    return null;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(MEMBER_FR_SESSION_KEY);
    for (const k of MEMBER_FR_SYNC_KEYS) localStorage.removeItem(k);
    setState({ status: "out" });
  }, []);

  return { state, login, logout };
}
