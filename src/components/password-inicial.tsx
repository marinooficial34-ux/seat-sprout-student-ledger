import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { KeyRound, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { SignOutButton } from "@/components/sign-out-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { definirPasswordInicialFn } from "@/lib/cuentas.functions";
import { PASSWORD_MIN_LENGTH, validarNuevaPassword } from "@/lib/password-rules";

/** Primer ingreso con contraseña temporal: hay que definir una propia antes de usar la aplicación. */
export function PasswordInicial({ email }: { email: string }) {
  const router = useRouter();
  const definir = useServerFn(definirPasswordInicialFn);
  const [password, setPassword] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const motivo = validarNuevaPassword(password, confirmacion);
    if (motivo) {
      toast.error(motivo);
      return;
    }
    setGuardando(true);
    try {
      await definir({ data: { password } });
      // El cambio puede cerrar la sesión anterior: se vuelve a entrar con la contraseña nueva.
      if (email) await supabase.auth.signInWithPassword({ email, password });
      toast.success("Contraseña guardada. Ya puedes usar MARINO ID.");
      await router.invalidate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar la contraseña.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-10">
      <form onSubmit={(event) => void enviar(event)} className="w-full max-w-md rounded-3xl border bg-card p-7 shadow-soft sm:p-9">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <KeyRound className="size-6" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-semibold">Crea tu contraseña</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Entraste con una contraseña temporal. Define una propia para continuar; nadie más la conocerá.
        </p>
        <div className="mt-6 grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="inicial">Nueva contraseña</Label>
            <Input id="inicial" type="password" autoComplete="new-password" minLength={PASSWORD_MIN_LENGTH} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder={`Mínimo ${PASSWORD_MIN_LENGTH} caracteres`} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="inicial-confirmacion">Repite la contraseña</Label>
            <Input id="inicial-confirmacion" type="password" autoComplete="new-password" required value={confirmacion} onChange={(event) => setConfirmacion(event.target.value)} />
          </div>
          <Button type="submit" className="rounded-xl" disabled={guardando}>
            {guardando && <Loader2 className="animate-spin" />} Guardar y continuar
          </Button>
          <SignOutButton className="w-full border" />
        </div>
      </form>
    </main>
  );
}
