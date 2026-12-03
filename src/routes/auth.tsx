import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { HeartPulse, Loader2, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";

import { AuthForm } from "@/components/auth-form";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Iniciar sesión | MARINO ID" },
      { name: "description", content: "Acceso privado para usuarios autorizados de MARINO ID." },
      { property: "og:title", content: "Iniciar sesión | MARINO ID" },
      { property: "og:description", content: "Acceso privado para usuarios autorizados de MARINO ID." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft">
        <HeartPulse className="size-5" />
      </div>
      <div>
        <p className="font-display text-2xl font-semibold leading-none">MARINO ID</p>
        <p className="mt-1 text-xs font-medium tracking-wide text-muted-foreground">TU SALUD EN MIS MANOS</p>
      </div>
    </div>
  );
}

function AuthPage() {
  const [comprobando, setComprobando] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let montado = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!montado) return;
      if (data.user) {
        void navigate({ to: "/salon", replace: true });
      } else {
        setComprobando(false);
      }
    });
    return () => {
      montado = false;
    };
  }, [navigate]);

  if (comprobando) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="size-7 animate-spin text-primary" aria-label="Comprobando sesión" />
      </main>
    );
  }

  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-[1.05fr_0.95fr]">
      <section className="auth-visual relative hidden overflow-hidden p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary-foreground/10">
            <HeartPulse className="size-5" />
          </div>
          <div>
            <p className="font-display text-2xl font-semibold leading-none">MARINO ID</p>
            <p className="mt-1 text-xs font-medium tracking-wide text-primary-foreground/70">TU SALUD EN MIS MANOS</p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl">
          <p className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-primary-foreground/70">
            <ShieldCheck className="size-4" /> Información protegida
          </p>
          <h2 className="font-display text-6xl font-semibold leading-[1.02] tracking-tight">
            Cada cupo, en su lugar.
          </h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-primary-foreground/75">
            Una vista sencilla para organizar estudiantes, consultar estados y mantener el salón al día.
          </p>
          <div className="mt-10 grid w-fit grid-cols-8 gap-2" aria-hidden="true">
            {Array.from({ length: 32 }, (_, index) => (
              <span key={index} className="size-4 rounded-sm bg-primary-foreground/15" />
            ))}
          </div>
        </div>

        <p className="relative z-10 text-sm text-primary-foreground/60">32 cupos · Una gestión clara</p>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-16">
        <div className="w-full max-w-md">
          <div className="mb-12 lg:hidden">
            <Brand />
          </div>
          <AuthForm />
        </div>
      </section>
    </main>
  );
}
