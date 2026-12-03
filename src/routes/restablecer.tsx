import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertCircle, ArrowLeft, Check, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { definirNuevaPassword, haySesionActiva } from "@/lib/auth-recuperacion";
import { PASSWORD_MIN_LENGTH, validarNuevaPassword } from "@/lib/password-rules";

export const Route = createFileRoute("/restablecer")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Crear contraseña nueva | MARINO ID" },
      {
        name: "description",
        content: "Define una contraseña nueva para tu cuenta de MARINO ID.",
      },
      { property: "og:title", content: "Crear contraseña nueva | MARINO ID" },
      {
        property: "og:description",
        content: "Define una contraseña nueva para tu cuenta de MARINO ID.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RestablecerPage,
});

type Estado = "comprobando" | "listo" | "sin-enlace";

function useSesionRecuperacion(): Estado {
  const [estado, setEstado] = useState<Estado>("comprobando");

  useEffect(() => {
    let montado = true;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (montado && session) setEstado("listo");
    });

    void (async () => {
      // El enlace del correo llega con un token en la dirección; el cliente lo lee
      // apenas carga la página, así que damos unos instantes antes de rendirnos.
      for (const espera of [0, 900, 2200]) {
        if (espera) await new Promise((resolver) => setTimeout(resolver, espera));
        if (!montado) return;
        if (await haySesionActiva()) {
          setEstado("listo");
          return;
        }
      }
      if (montado) setEstado("sin-enlace");
    })();

    return () => {
      montado = false;
      subscription.unsubscribe();
    };
  }, []);

  return estado;
}

function RestablecerPage() {
  const estado = useSesionRecuperacion();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [guardando, setGuardando] = useState(false);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = validarNuevaPassword(password, confirmacion);
    if (error) {
      toast.error(error);
      return;
    }

    setGuardando(true);
    try {
      await definirNuevaPassword(password);
      toast.success("Contraseña actualizada. Ya puedes ingresar.");
      await navigate({ to: "/salon", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No pudimos guardar la contraseña.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-10">
      <div className="w-full max-w-md">
        <Link
          to="/auth"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Volver a iniciar sesión
        </Link>

        <div className="rounded-3xl border bg-card p-7 shadow-soft sm:p-9">
          {estado === "comprobando" && (
            <div className="flex items-center justify-center gap-3 py-8 text-muted-foreground">
              <Loader2 className="size-5 animate-spin text-primary" /> Comprobando el enlace…
            </div>
          )}

          {estado === "sin-enlace" && (
            <div role="alert">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-pending-soft text-pending-foreground">
                <AlertCircle className="size-6" />
              </div>
              <h1 className="mt-6 text-center font-display text-3xl font-semibold">Ese enlace ya no sirve</h1>
              <p className="mt-3 text-center leading-relaxed text-muted-foreground">
                El enlace venció o ya se usó. Solicita uno nuevo y ábrelo desde el correo que recibiste.
              </p>
              <Button className="mt-6 w-full" asChild>
                <Link to="/recuperar">Solicitar un enlace nuevo</Link>
              </Button>
            </div>
          )}

          {estado === "listo" && (
            <>
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Lock className="size-6" />
              </div>
              <h1 className="mt-6 text-center font-display text-3xl font-semibold">Crea tu contraseña nueva</h1>
              <p className="mt-3 text-center leading-relaxed text-muted-foreground">
                Elige una contraseña de al menos {PASSWORD_MIN_LENGTH} caracteres.
              </p>

              <form className="mt-7 space-y-5" onSubmit={(event) => void enviar(event)}>
                <div className="space-y-2">
                  <Label htmlFor="nueva-password">Contraseña nueva</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="nueva-password"
                      type={mostrar ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={PASSWORD_MIN_LENGTH}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder={`Mínimo ${PASSWORD_MIN_LENGTH} caracteres`}
                      className="h-12 rounded-xl bg-background pl-10 pr-11"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                      onClick={() => setMostrar((visible) => !visible)}
                      aria-label={mostrar ? "Ocultar contraseña" : "Mostrar contraseña"}
                    >
                      {mostrar ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmar-password">Confirmar contraseña</Label>
                  <div className="relative">
                    <Check className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="confirmar-password"
                      type={mostrar ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={PASSWORD_MIN_LENGTH}
                      value={confirmacion}
                      onChange={(event) => setConfirmacion(event.target.value)}
                      placeholder="Repite la contraseña"
                      className="h-12 rounded-xl bg-background pl-10"
                    />
                  </div>
                </div>

                <Button type="submit" size="lg" className="h-12 w-full rounded-xl" disabled={guardando}>
                  {guardando ? <Loader2 className="animate-spin" /> : <Lock />}
                  {guardando ? "Guardando…" : "Guardar y entrar"}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
