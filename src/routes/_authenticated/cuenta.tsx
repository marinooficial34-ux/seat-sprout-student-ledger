import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppHeader } from "@/components/app-header";
import { SignOutButton } from "@/components/sign-out-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { PASSWORD_MIN_LENGTH, validarNuevaPassword } from "@/lib/password-rules";

export const Route = createFileRoute("/_authenticated/cuenta")({
  head: () => ({
    meta: [
      { title: "Mi cuenta | MARINO ID" },
      { name: "description", content: "Tus datos de acceso y cambio de contraseña en MARINO ID." },
      { property: "og:title", content: "Mi cuenta | MARINO ID" },
      { property: "og:description", content: "Tus datos de acceso y cambio de contraseña en MARINO ID." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CuentaPage,
});

function CuentaPage() {
  const { esAdmin, userEmail } = Route.useRouteContext();
  const [password, setPassword] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function cambiarPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const motivo = validarNuevaPassword(password, confirmacion);
    if (motivo) {
      toast.error(motivo);
      return;
    }
    setGuardando(true);
    const { error } = await supabase.auth.updateUser({ password });
    setGuardando(false);
    if (error) {
      toast.error("No se pudo cambiar la contraseña. Usa una distinta a la actual e inténtalo de nuevo.");
      return;
    }
    setPassword("");
    setConfirmacion("");
    toast.success("Contraseña actualizada.");
  }

  return (
    <div className="min-h-dvh bg-background">
      <AppHeader />
      <main className="mx-auto max-w-xl px-4 py-7 sm:px-6 sm:py-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Mi cuenta</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">Tus datos de acceso</h1>

        <section className="mt-8 rounded-2xl border bg-card p-5 shadow-soft">
          <dl className="grid gap-4 text-sm">
            <div>
              <dt className="text-muted-foreground">Correo</dt>
              <dd className="mt-1 truncate font-medium">{userEmail}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Tipo de cuenta</dt>
              <dd className="mt-1 font-medium">{esAdmin ? "Administración" : "Estudiante"}</dd>
            </div>
          </dl>
        </section>

        <form onSubmit={(event) => void cambiarPassword(event)} className="mt-4 rounded-2xl border bg-card p-5 shadow-soft">
          <h2 className="font-display text-2xl font-semibold">Cambiar contraseña</h2>
          <div className="mt-4 grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="nueva">Nueva contraseña</Label>
              <Input id="nueva" type="password" autoComplete="new-password" minLength={PASSWORD_MIN_LENGTH} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder={`Mínimo ${PASSWORD_MIN_LENGTH} caracteres`} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="confirmacion">Repite la nueva contraseña</Label>
              <Input id="confirmacion" type="password" autoComplete="new-password" required value={confirmacion} onChange={(event) => setConfirmacion(event.target.value)} />
            </div>
            <Button type="submit" className="rounded-xl" disabled={guardando}>
              {guardando && <Loader2 className="animate-spin" />} Guardar contraseña
            </Button>
          </div>
        </form>

        <SignOutButton className="mt-4 w-full border" />
      </main>
    </div>
  );
}
