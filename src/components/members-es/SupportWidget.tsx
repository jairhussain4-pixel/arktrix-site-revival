import { useState } from "react";

export function SupportWidget() {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-8 text-center">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
      >
        {open ? "Cerrar ayuda" : "¿Necesitas ayuda?"}
      </button>
      {open && (
        <div className="mt-3 rounded-2xl border border-border bg-card p-4 text-left text-sm text-muted-foreground">
          <p>Si no puedes entrar o tienes una duda sobre tu acceso, escríbenos y te ayudaremos.</p>
          <p className="mt-2">
            Correo:{" "}
            <a className="font-semibold text-primary" href="mailto:support@timetoprosperity.com">
              support@timetoprosperity.com
            </a>
          </p>
          <p className="mt-2">
            También puedes visitar la página de{" "}
            <a className="font-semibold text-primary" href="/es/support">
              soporte
            </a>
            .
          </p>
        </div>
      )}
    </div>
  );
}
