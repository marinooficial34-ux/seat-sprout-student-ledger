import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, Eye, EyeOff, Inbox, KeyRound, Loader2, Lock, Mail, UserCheck } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

type Modo = "ingresar" | "crear";

function mensajeError(mensaje: string): string {
  const normalizado = mensaje.toLowerCase();
  if (normalizado.includes("invalid login credentials")) {
    return "El correo o la contraseña no son correctos.";
  }
  if (normalizado.includes("email not confirmed")) {
    return "Primero confirma tu correo mediante el enlace que te enviamos.";
  }
  if (normalizado.includes("user already registered")) {
    return "Ya existe una cuenta con este correo. Prueba a iniciar sesión.";
  }
  return "No pudimos completar la solicitud. Revisa los datos e inténtalo de nuevo.";
}

export function AuthForm() {
  const [modo, setModo] = useState<Modo>("ingresar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [confirmacionEnviada, setConfirmacionEnviada] = useState(false);
  const [ayudaAbierta, setAyudaAbierta] = useState(false);
  const ayudaRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCargando(true);
    setConfirmacionEnviada(false);

    if (modo === "ingresar") {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      setCargando(false);
      if (error) {
        toast.error(mensajeError(error.message));
        return;
      }
      await navigate({ to: "/salon", replace: true });
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: window.location.origin },
    });
    setCargando(false);

    if (error) {
      toast.error(mensajeError(error.message));
      return;
    }

    if (data.session) {
      await navigate({ to: "/salon", replace: true });
      return;
    }

    setConfirmacionEnviada(true);
  }

  return (
    <div className="w-full max-w-md">
      <div className="mb-8">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-primary">Acceso privado</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          {modo === "ingresar" ? "Bienvenido de nuevo" : "Solicita tu acceso"}
        </h1>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          {modo === "ingresar"
            ? "Ingresa con tu cuenta autorizada para administrar el salón."
            : "Crea tu cuenta. El administrador deberá activarla antes de que puedas ingresar."}
        </p>
      </div>

      <div className="mb-6 grid grid-cols-2 rounded-xl bg-muted p-1" aria-label="Opciones de acceso">
        {(["ingresar", "crear"] as const).map((opcion) => (
          <button
            key={opcion}
            type="button"
            onClick={() => {
              setModo(opcion);
              setConfirmacionEnviada(false);
            }}
            className={cn(
              "rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors",
              modo === opcion
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
            aria-pressed={modo === opcion}
          >
            {opcion === "ingresar" ? "Iniciar sesión" : "Crear cuenta"}
          </button>
        ))}
      </div>

      {confirmacionEnviada ? (
        <div className="rounded-2xl border border-available/30 bg-available-soft p-5" role="status">
          <h2 className="font-semibold text-available-foreground">Revisa tu correo</h2>
          <p className="mt-2 text-sm leading-relaxed text-available-foreground/80">
            Enviamos un enlace de confirmación a <strong>{email}</strong>. Después de confirmarlo, inicia sesión.
          </p>
          <Button className="mt-5 w-full" onClick={() => setModo("ingresar")}>
            Volver a iniciar sesión
          </Button>
        </div>
      ) : (
        <form className="space-y-5" onSubmit={(event) => void enviar(event)}>
          <div className="space-y-2">
            <Label htmlFor="email">Correo electrónico</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="tu@correo.com"
                className="h-12 rounded-xl bg-card pl-10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Contraseña</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                type={mostrarPassword ? "text" : "password"}
                autoComplete={modo === "ingresar" ? "current-password" : "new-password"}
                required
                minLength={modo === "crear" ? 8 : 1}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={modo === "crear" ? "Mínimo 8 caracteres" : "Tu contraseña"}
                className="h-12 rounded-xl bg-card pl-10 pr-11"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                onClick={() => setMostrarPassword((visible) => !visible)}
                aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {mostrarPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {modo === "ingresar" && (
            <div className="flex justify-end">
              <Link to="/recuperar" className="text-sm font-medium text-primary hover:underline">
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
          )}

          <Button type="submit" size="lg" className="h-12 w-full rounded-xl" disabled={cargando}>
            {cargando ? <Loader2 className="animate-spin" /> : <ArrowRight />}
            {cargando
              ? "Un momento…"
              : modo === "ingresar"
                ? "Ingresar al salón"
                : "Crear mi cuenta"}
          </Button>
        </form>
      )}

      <div className="mt-6" ref={ayudaRef}>
        <button
          type="button"
          onClick={() => {
            const abrir = !ayudaAbierta;
            setAyudaAbierta(abrir);
            if (abrir) {
              requestAnimationFrame(() =>
                ayudaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
              );
            }
          }}
          aria-expanded={ayudaAbierta}
          className="flex w-full items-center justify-between rounded-xl border bg-card px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
        >
          ¿No puedes entrar?
          <ChevronDown
            className={cn("size-4 text-muted-foreground transition-transform", ayudaAbierta && "rotate-180")}
          />
        </button>

        {ayudaAbierta && (
          <ul className="mt-2 space-y-3 rounded-xl border bg-card p-4 text-sm leading-relaxed text-muted-foreground">
            <li className="flex gap-2.5">
              <KeyRound className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                Olvidaste la contraseña: pulsa <strong className="text-foreground">¿Olvidaste tu contraseña?</strong>{" "}
                y pide un enlace. Puedes pedirlo las veces que haga falta.
              </span>
            </li>
            <li className="flex gap-2.5">
              <Inbox className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                El enlace no llega o ya venció: revisa la carpeta de spam y pídelo otra vez. Si sigue sin llegar,
                el administrador te restablece la contraseña.
              </span>
            </li>
            <li className="flex gap-2.5">
              <UserCheck className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                Tu cuenta es nueva y ves «Acceso pendiente»: falta que el administrador la active.
              </span>
            </li>
          </ul>
        )}
      </div>

      <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <Lock className="mt-0.5 size-3.5 shrink-0" />
        Solo las cuentas activadas por el administrador pueden consultar o modificar la información.
      </p>
    </div>
  );
}
