import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2 } from "lucide-react";

import { AppHeader } from "@/components/app-header";
import { cuposQueryOptions } from "@/lib/cupos";
import { codigoIntegrante, pagoAlDia, type Cupo } from "@/lib/cupos-model";

export const Route = createFileRoute("/_authenticated/pagos")({
  beforeLoad: ({ context }) => {
    if (!context.esAdmin) throw redirect({ to: "/menu", replace: true });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(cuposQueryOptions),
  head: () => ({
    meta: [
      { title: "Pagos | MARINO ID" },
      { name: "description", content: "Resumen de pagos de los integrantes de MARINO ID." },
      { property: "og:title", content: "Pagos | MARINO ID" },
      { property: "og:description", content: "Resumen de pagos de los integrantes de MARINO ID." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PagosPage,
  errorComponent: PagosError,
  notFoundComponent: () => <Aviso texto="No encontramos esta página." />,
});

function Aviso({ texto, onRetry }: { texto: string; onRetry?: () => void }) {
  return (
    <div className="min-h-dvh bg-background">
      <AppHeader />
      <div className="mx-auto max-w-md px-4 py-16 text-center" role="alert">
        <p className="text-muted-foreground">{texto}</p>
        {onRetry && (
          <button onClick={onRetry} className="mt-5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            Intentar de nuevo
          </button>
        )}
      </div>
    </div>
  );
}

function PagosError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <Aviso
      texto="No pudimos cargar los pagos."
      onRetry={() => {
        void router.invalidate();
        reset();
      }}
    />
  );
}

function Lista({ titulo, personas, alDia }: { titulo: string; personas: Cupo[]; alDia: boolean }) {
  const Icono = alDia ? CheckCircle2 : AlertCircle;
  return (
    <section className="rounded-2xl border bg-card p-5 shadow-soft">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
        <Icono className={alDia ? "size-5 text-primary" : "size-5 text-pending-foreground"} />
        {titulo} <span className="text-base font-normal text-muted-foreground">({personas.length})</span>
      </h2>
      {personas.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Nadie en esta lista.</p>
      ) : (
        <ul className="mt-4 divide-y">
          {personas.map((persona) => (
            <li key={persona.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 py-3">
              <span className="rounded-lg bg-muted px-2 py-1 text-xs font-semibold">{codigoIntegrante(persona.numero_cupo)}</span>
              <span className="truncate text-sm font-medium">{persona.nombre}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PagosPage() {
  const { data: cupos } = useSuspenseQuery(cuposQueryOptions);
  const ocupados = cupos.filter((cupo) => cupo.estado_cupo === "ocupado");
  const alDia = ocupados.filter((cupo) => pagoAlDia(cupo.estado_pago));
  const pendientes = ocupados.filter((cupo) => !pagoAlDia(cupo.estado_pago));

  return (
    <div className="min-h-dvh bg-background">
      <AppHeader />
      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Pagos</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Estado de pagos</h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Para registrar un pago o ver el historial, abre la ficha de la persona en{" "}
          <Link to="/salon" className="font-semibold text-primary underline-offset-4 hover:underline">Personas</Link>.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Lista titulo="Pendientes" personas={pendientes} alDia={false} />
          <Lista titulo="Al día" personas={alDia} alDia />
        </div>
      </main>
    </div>
  );
}
