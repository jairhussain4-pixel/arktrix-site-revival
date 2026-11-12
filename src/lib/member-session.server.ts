/** Email-only member session: HMAC-signed token "email.signature" (no password by owner's choice). */
const enc = new TextEncoder();

async function hmac(value: string): Promise<string> {
  const secret = process.env["MEMBER_SESSION_SECRET"];
  if (!secret) throw new Error("MEMBER_SESSION_SECRET is not configured");
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(value)));
  return btoa(String.fromCharCode(...sig)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function signMember(email: string): Promise<string> {
  const e = btoa(email).replace(/=+$/, "");
  return `${e}.${await hmac(email)}`;
}

/** Returns the email if the token is valid, else null. Constant-time compare. */
export async function verifyMember(token: string): Promise<string | null> {
  const [e, sig] = token.split(".");
  if (!e || !sig) return null;
  let email: string;
  try { email = atob(e); } catch { return null; }
  const expected = await hmac(email);
  if (expected.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0 ? email : null;
}
