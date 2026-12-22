import { useCallback, useEffect, useState } from "react";

import { MEMBER_ES_SESSION_KEY } from "@/lib/members-content-es";

export interface MemberSession {
  email: string;
  token: string;
}

export type MemberSessionState =
  | { status: "loading" }
  | { status: "out" }
  | { status: "in"; session: MemberSession };

function isMemberSession(value: unknown): value is MemberSession {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  if (!("email" in value) || !("token" in value)) return false;
  return typeof value.email === "string" && typeof value.token === "string" && value.email.length > 0;
}

function readSession(): MemberSession | null {
  try {
    const raw = localStorage.getItem(MEMBER_ES_SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isMemberSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function useMemberSession() {
  const [state, setState] = useState<MemberSessionState>({ status: "loading" });

  useEffect(() => {
    const session = readSession();
    setState(session ? { status: "in", session } : { status: "out" });
  }, []);

  const login = useCallback(async (email: string): Promise<string | null> => {
    const trimmed = email.trim().toLowerCase();
    if (!isValidEmail(trimmed)) {
      return "Escribe un correo válido.";
    }
    const session: MemberSession = { email: trimmed, token: trimmed };
    try {
      localStorage.setItem(MEMBER_ES_SESSION_KEY, JSON.stringify(session));
    } catch {
      return "No pudimos guardar tu sesión en este dispositivo. Inténtalo de nuevo.";
    }
    setState({ status: "in", session });
    return null;
  }, []);

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(MEMBER_ES_SESSION_KEY);
    } catch {
      // Ignore storage errors and still sign the member out of the current view.
    }
    setState({ status: "out" });
  }, []);

  return { state, login, logout };
}
