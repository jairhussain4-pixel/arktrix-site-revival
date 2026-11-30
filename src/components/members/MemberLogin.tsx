import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SupportWidget } from "./SupportWidget";

export interface MemberLoginProps {
  onRequestCode: (email: string) => Promise<{ challenge?: string; error?: string }>;
  onLogin: (email: string, code: string, challenge: string) => Promise<string | null>;
}

/** Entry screen for the members app: email, then the 6-digit code sent to it. */
export function MemberLogin({ onRequestCode, onLogin }: MemberLoginProps) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitEmail(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const r = await onRequestCode(email);
    if (r.challenge) { setChallenge(r.challenge); setCode(""); } else setError(r.error ?? "Please try again.");
    setBusy(false);
  }

  async function submitCode(e: FormEvent) {
    e.preventDefault();
    if (!challenge) return;
    setBusy(true); setError(null);
    setError(await onLogin(email, code, challenge));
    setBusy(false);
  }

  return (
    <main className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-6">
      <p className="font-display text-4xl font-bold text-primary">Seed of Faith</p>
      <h1 className="mt-3 font-display text-2xl font-semibold">Enter your Sanctuary</h1>
      {!challenge ? (
        <>
          <p className="mt-2 text-sm text-muted-foreground">
            Type the email you used at checkout. We'll send you a short code. Your missions, streak and conversations are saved to it, on any device.
          </p>
          <form onSubmit={submitEmail} className="mt-6 flex flex-col gap-3">
            <Input type="email" required maxLength={255} autoComplete="email" placeholder="your@email.com"
              value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Your email" className="h-12 text-base" />
            <Button type="submit" disabled={busy} className="h-12 text-base font-bold">{busy ? "Sending…" : "Send my code"}</Button>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </form>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted-foreground">
            We sent a 6-digit code to <strong className="text-foreground">{email}</strong>. Check your inbox (and spam folder).
          </p>
          <form onSubmit={submitCode} className="mt-6 flex flex-col gap-3">
            <Input inputMode="numeric" autoComplete="one-time-code" required pattern="\d{6}" maxLength={6} placeholder="123456"
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} aria-label="Your code" className="h-12 text-center text-xl tracking-[0.4em]" />
            <Button type="submit" disabled={busy} className="h-12 text-base font-bold">{busy ? "Entering…" : "Enter"}</Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => { setChallenge(null); setError(null); }}>Use another email</Button>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </form>
        </>
      )}
      <SupportWidget />
    </main>
  );
}
