import { useCallback, useEffect, useState } from "react";
import { MEMBER_PT_SYNC_KEYS, MEMBER_SESSION_KEY } from "@/lib/member-sync-keys";

export interface MemberSession {
  email: string;
  token: string;
}
type State = { status: "loading" } | { status: "out" } | { status: "in"; session: MemberSession };

function collectLocal(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of MEMBER_PT_SYNC_KEYS) {
    try {
      const raw = localStorage.getItem(k);
      if (raw) out[k] = JSON.parse(raw);
    } catch {
      /* skip corrupt */
    }
  }
  return out;
}

async function push(token: string): Promise<void> {
  await fetch("/api/public/member-sync", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token, data: collectLocal() }),
    keepalive: true,
  }).catch(() => undefined);
}

function localizeLoginError(err?: string): string {
  if (!err || err === "Please enter a valid email.") return "Por favor, introduz um email válido.";
  if (err === "Try again.") return "Não foi possível iniciar sessão. Por favor, tenta novamente.";
  return err;
}

/** Sessão de membro apenas por email e sincronização isolada das chaves ttp_pt_*. */
export function useMemberSessionPt() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(MEMBER_SESSION_KEY);
      const s = raw ? (JSON.parse(raw) as MemberSession) : null;
      if (!s?.token) {
        setState({ status: "out" });
        return;
      }
      setState({ status: "in", session: s });
      void fetch("/api/public/member-sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: s.token, data: collectLocal() }),
      })
        .then((r) => {
          if (r.status === 401) {
            localStorage.removeItem(MEMBER_SESSION_KEY);
            setState({ status: "out" });
          }
        })
        .catch(() => undefined);
    } catch {
      setState({ status: "out" });
    }
  }, []);

  useEffect(() => {
    if (state.status !== "in") return;
    const token = state.session.token;
    let t: ReturnType<typeof setTimeout> | undefined;
    const onChange = () => {
      clearTimeout(t);
      t = setTimeout(() => void push(token), 1500);
    };
    window.addEventListener("ttp-local", onChange);
    return () => {
      window.removeEventListener("ttp-local", onChange);
      clearTimeout(t);
    };
  }, [state]);

  const login = useCallback(async (email: string): Promise<string | null> => {
    const res = await fetch("/api/public/member-login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as {
      email?: string;
      token?: string;
      data?: Record<string, unknown>;
      error?: string;
    } | null;
    if (!res?.ok || !json?.token || !json.email) return localizeLoginError(json?.error);
    const saved = json.data ?? {};
    const hasPtData = MEMBER_PT_SYNC_KEYS.some((k) => k in saved);
    if (hasPtData) {
      for (const k of MEMBER_PT_SYNC_KEYS) {
        if (k in saved) localStorage.setItem(k, JSON.stringify(saved[k]));
        else localStorage.removeItem(k);
      }
    } else {
      await push(json.token);
    }
    const session = { email: json.email, token: json.token };
    localStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify(session));
    setState({ status: "in", session });
    return null;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(MEMBER_SESSION_KEY);
    for (const k of MEMBER_PT_SYNC_KEYS) localStorage.removeItem(k);
    setState({ status: "out" });
  }, []);

  return { state, login, logout };
}
