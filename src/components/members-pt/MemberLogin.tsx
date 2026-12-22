import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SupportWidget } from "./SupportWidget";

export interface MemberLoginProps {
  onLogin: (email: string) => Promise<string | null>;
}

/** Ecrã de entrada da área de membros em pt-PT: apenas email, acesso imediato. */
export function MemberLogin({ onLogin }: MemberLoginProps) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setError(await onLogin(email));
    setBusy(false);
  }

  return (
    <main className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-6">
      <p className="font-display text-4xl font-bold text-primary">Semente de Fé</p>
      <h1 className="mt-3 font-display text-2xl font-semibold">Entra no teu Santuário</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Introduz o email que usaste no pagamento. As tuas missões, sequência e conversas ficam guardadas nele, em qualquer dispositivo.
      </p>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
        <Input
          type="email"
          required
          maxLength={255}
          autoComplete="email"
          placeholder="o-teu@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="O teu email"
          className="h-12 text-base"
        />
        <Button type="submit" disabled={busy} className="h-12 text-base font-bold">
          {busy ? "A entrar…" : "Entrar"}
        </Button>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </form>
      <SupportWidget />
    </main>
  );
}
