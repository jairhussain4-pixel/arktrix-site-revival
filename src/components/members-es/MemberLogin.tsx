import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SupportWidget } from "./SupportWidget";

export interface MemberLoginProps {
  onLogin: (email: string) => Promise<string | null>;
}

/** Entry screen for the members app: email only, instant access. */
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
      <p className="font-display text-4xl font-bold text-primary">Semilla de Fe</p>
      <h1 className="mt-3 font-display text-2xl font-semibold">Entra a tu Santuario</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Escribe el correo que usaste al pagar. Tus misiones, racha y conversaciones quedan guardadas en él, en cualquier
        dispositivo.
      </p>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
        <Input
          type="email"
          required
          maxLength={255}
          autoComplete="email"
          placeholder="tu@correo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="Tu correo"
          className="h-12 text-base"
        />
        <Button type="submit" disabled={busy} className="h-12 text-base font-bold">
          {busy ? "Entrando…" : "Entrar"}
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
