import { useCallback, useEffect, useState } from "react";
import { MEMBER_SESSION_KEY, MEMBER_SYNC_KEYS } from "@/lib/member-sync-keys";

export interface MemberSession { email: string; token: string }
type State = { status: "loading" } | { status: "out" } | { status: "in"; session: MemberSession };

function collectLocal(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of MEMBER_SYNC_KEYS) {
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
      const raw = localStorage.getItem(MEMBER_SESSION_KEY);
      const s = raw ? (JSON.parse(raw) as MemberSession) : null;
      if (!s?.token) { setState({ status: "out" }); return; }
      setState({ status: "in", session: s });
      // Sessions issued before email confirmation are no longer valid: check once and ask to sign in again.
      void fetch("/api/public/member-sync", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: s.token, data: collectLocal() }),
      }).then((r) => {
        if (r.status === 401) { localStorage.removeItem(MEMBER_SESSION_KEY); setState({ status: "out" }); }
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

  /** Step 1: emails a sign-in code. Returns the challenge, or an error message. */
  const requestCode = useCallback(async (email: string): Promise<{ challenge?: string; error?: string }> => {
    const res = await fetch("/api/public/member-login", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }),
    }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { challenge?: string; error?: string } | null;
    if (!res?.ok || !json?.challenge) return { error: json?.error ?? "Could not send your code. Please try again." };
    return { challenge: json.challenge };
  }, []);

  /** Step 2: confirms the emailed code and signs in. Returns an error message or null. */
  const login = useCallback(async (email: string, code: string, challenge: string): Promise<string | null> => {
    const res = await fetch("/api/public/member-login", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, code, challenge }),
    }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { email?: string; token?: string; data?: Record<string, unknown>; error?: string } | null;
    if (!res?.ok || !json?.token || !json.email) return json?.error ?? "Could not sign in. Please try again.";
    const saved = json.data ?? {};
    if (Object.keys(saved).length > 0) {
      // Account already has progress: load it on this device.
      for (const k of MEMBER_SYNC_KEYS) {
        if (k in saved) localStorage.setItem(k, JSON.stringify(saved[k]));
        else localStorage.removeItem(k);
      }
    } else {
      await push(json.token); // first sign-in: keep what this device already has
    }
    const session = { email: json.email, token: json.token };
    localStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify(session));
    setState({ status: "in", session });
    return null;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(MEMBER_SESSION_KEY);
    for (const k of MEMBER_SYNC_KEYS) localStorage.removeItem(k);
    setState({ status: "out" });
  }, []);

  return { state, requestCode, login, logout };
}
