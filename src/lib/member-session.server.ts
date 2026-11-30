/** Member session: an email is proven by a one-time code sent to it, then an HMAC-signed session token is issued. */
const enc = new TextEncoder();
const SESSION_PREFIX = "session|v2|";
const CODE_PREFIX = "code|v1|";
export const LOGIN_CODE_TTL_MS = 15 * 60 * 1000;

async function hmac(value: string): Promise<string> {
  const secret = process.env["MEMBER_SESSION_SECRET"];
  if (!secret) throw new Error("MEMBER_SESSION_SECRET is not configured");
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(value)));
  return btoa(String.fromCharCode(...sig)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function sameString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function generateLoginCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
  return String(n % 1_000_000).padStart(6, "0");
}

/** Stateless challenge binding email + code + expiry; the code itself is only ever emailed. */
export async function signLoginChallenge(email: string, code: string, now = Date.now()): Promise<string> {
  const exp = now + LOGIN_CODE_TTL_MS;
  return `${exp}.${await hmac(`${CODE_PREFIX}${email}|${code}|${exp}`)}`;
}

export async function verifyLoginChallenge(email: string, code: string, challenge: string, now = Date.now()): Promise<boolean> {
  const [expRaw, sig] = challenge.split(".");
  const exp = Number(expRaw);
  if (!sig || !Number.isFinite(exp) || exp < now) return false;
  return sameString(await hmac(`${CODE_PREFIX}${email}|${code}|${exp}`), sig);
}

export async function signMember(email: string): Promise<string> {
  const e = btoa(email).replace(/=+$/, "");
  return `${e}.${await hmac(SESSION_PREFIX + email)}`;
}

/** Returns the email if the session token is valid, else null. */
export async function verifyMember(token: string): Promise<string | null> {
  const [e, sig] = token.split(".");
  if (!e || !sig) return null;
  let email: string;
  try { email = atob(e); } catch { return null; }
  return sameString(await hmac(SESSION_PREFIX + email), sig) ? email : null;
}
