import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Mail, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { solicitarEnlaceRecuperacion } from "@/lib/auth-recuperacion";

export const Route = createFileRoute("/recuperar")({
  head: () => ({
    meta: [
      { title: "Recuperar contraseña | MARINO ID" },
      {
        name: "description",
        content: "Solicita un enlace por correo para crear una contraseña nueva en MARINO ID.",
      },
      { property: "og:title", content: "Recuperar contraseña | MARINO ID" },
      {
        property: "og:description",
        content: "Solicita un enlace por correo para crear una contraseña nueva.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RecuperarPage,
});

function RecuperarPage() {
  const [email, setEmail] = useState("");
  const [cargando, setCargando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCargando(true);
    try {
      await solicitarEnlaceRecuperacion(email);
      setEnviado(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No pudimos enviar el correo.");
    } finally {
      setCargando(false);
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
          {enviado ? (
            <div role="status">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-available-soft text-available-foreground">
                <MailCheck className="size-6" />
              </div>
              <h1 className="mt-6 text-center font-display text-3xl font-semibold">Revisa tu correo</h1>
              <p className="mt-3 text-center leading-relaxed text-muted-foreground">
                Enviamos un enlace para crear una contraseña nueva a <strong>{email.trim()}</strong>.
              </p>
              <p className="mt-3 text-center text-sm leading-relaxed text-muted-foreground">
                Si no lo ves en la bandeja de entrada, revisa la carpeta de spam. El enlace vence en una hora.
              </p>
              <Button className="mt-6 w-full" variant="outline" onClick={() => setEnviado(false)}>
                Usar otro correo
              </Button>
            </div>
          ) : (
            <>
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Mail className="size-6" />
              </div>
              <h1 className="mt-6 text-center font-display text-3xl font-semibold">¿Olvidaste tu contraseña?</h1>
              <p className="mt-3 text-center leading-relaxed text-muted-foreground">
                Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.
              </p>

              <form className="mt-7 space-y-5" onSubmit={(event) => void enviar(event)}>
                <div className="space-y-2">
                  <Label htmlFor="recuperar-email">Correo electrónico</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="recuperar-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="tu@correo.com"
                      className="h-12 rounded-xl bg-background pl-10"
                    />
                  </div>
                </div>

                <Button type="submit" size="lg" className="h-12 w-full rounded-xl" disabled={cargando}>
                  {cargando ? <Loader2 className="animate-spin" /> : <MailCheck />}
                  {cargando ? "Enviando…" : "Enviar enlace"}
                </Button>
              </form>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
          ¿Cambiaste de correo o el enlace no llega? Pídele al administrador que reactive tu acceso.
        </p>
      </div>
    </main>
  );
}
