import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HeartPulse,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { CupoDialog } from "@/components/cupo-dialog";
import { SignOutButton } from "@/components/sign-out-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cuposQueryOptions } from "@/lib/cupos";
import { buscarIntegrantes, pagoAlDia, resumenCupos, type Cupo } from "@/lib/cupos-model";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/salon")({
  head: () => ({
    meta: [
      { title: "Panel de cupos | MARINO ID" },
      { name: "description", content: "Panel privado para consultar y administrar los 32 cupos del salón." },
      { property: "og:title", content: "Panel de cupos | MARINO ID" },
      { property: "og:description", content: "Consulta disponibilidad, estudiantes y estados de pago." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => {
    if (!context.cuentaActiva) return;
    return context.queryClient.ensureQueryData(cuposQueryOptions);
  },
  component: SalonPage,
  pendingComponent: CuposCargando,
  errorComponent: CuposError,
  notFoundComponent: () => <div>No se encontró el panel.</div>,
});

function CuposCargando() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background">
      <div className="flex items-center gap-3 text-muted-foreground">
        <Loader2 className="size-5 animate-spin text-primary" /> Cargando los cupos…
      </div>
    </main>
  );
}

function CuposError({ error }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-5">
      <div className="max-w-md text-center" role="alert">
        <AlertCircle className="mx-auto size-9 text-destructive" />
        <h1 className="mt-4 font-display text-3xl font-semibold">No pudimos cargar el salón</h1>
        <p className="mt-3 text-muted-foreground">{error instanceof Error ? error.message : "Ocurrió un error inesperado."}</p>
        <Button className="mt-6" onClick={() => void router.invalidate()}>Intentar de nuevo</Button>
      </div>
    </main>
  );
}

function estadoCupo(cupo: Cupo): string {
  if (cupo.estado_cupo === "ocupado") return "Ocupado";
  if (cupo.estado_cupo === "reservado") return "Reservado";
  return "Disponible";
}

function CupoCard({ cupo, onSelect }: { cupo: Cupo; onSelect: (cupo: Cupo) => void }) {
  const ocupado = cupo.estado_cupo === "ocupado";
  const disponible = cupo.estado_cupo === "disponible";
  const alDia = pagoAlDia(cupo.estado_pago);

  return (
    <button
      type="button"
      onClick={() => onSelect(cupo)}
      className={cn(
        "group flex min-h-32 flex-col rounded-2xl border p-3 text-left shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-36 sm:p-4",
        ocupado && "border-occupied/20 bg-occupied-soft",
        disponible && "border-available/25 bg-card hover:border-available/60 hover:bg-available-soft",
        !ocupado && !disponible && "border-pending/25 bg-pending-soft",
      )}
      aria-label={`Cupo ${cupo.numero_cupo ?? "sin número"}, ${estadoCupo(cupo)}${cupo.nombre ? `, ${cupo.nombre}` : ""}`}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="font-display text-3xl font-semibold leading-none tracking-tight sm:text-4xl">
          {String(cupo.numero_cupo ?? "—").padStart(2, "0")}
        </span>
        <span
          className={cn(
            "mt-0.5 flex size-6 items-center justify-center rounded-full",
            ocupado ? "bg-occupied text-occupied-foreground" : "bg-available text-available-foreground",
            !ocupado && !disponible && "bg-pending text-pending-foreground",
          )}
        >
          {ocupado ? <User className="size-3.5" /> : disponible ? <Plus className="size-3.5" /> : <Clock className="size-3.5" />}
        </span>
      </div>
      <div className="mt-auto pt-4">
        <p className="truncate text-xs font-semibold sm:text-sm">
          {ocupado ? cupo.nombre || "Estudiante registrado" : estadoCupo(cupo)}
        </p>
        <p className="mt-1 flex items-center gap-1 truncate text-[10px] text-muted-foreground sm:text-xs">
          {ocupado ? (
            <>
              <span className={cn("size-1.5 shrink-0 rounded-full", alDia ? "bg-available" : "bg-pending")} />
              {alDia ? "Pago al día" : "Pago pendiente"}
            </>
          ) : (
            estadoCupo(cupo)
          )}
        </p>
      </div>
    </button>
  );
}

function SalonPage() {
  const { data: cupos, isRefetching } = useSuspenseQuery(cuposQueryOptions);
  const { userEmail } = Route.useRouteContext();
  const [seleccionado, setSeleccionado] = useState<Cupo | null>(null);
  const queryClient = useQueryClient();
  // La búsqueda vive en estado local: llevarla a la URL repetiría la verificación de sesión en cada tecla.
  const [busqueda, setBusqueda] = useState("");
  const resumen = resumenCupos(cupos);
  const buscando = busqueda.trim() !== "";
  const visibles = buscarIntegrantes(cupos, busqueda);

  function agregarIntegrante() {
    const libre = cupos.find((cupo) => cupo.estado_cupo === "disponible" && cupo.numero_cupo !== null);
    if (libre) setSeleccionado(libre);
    else toast.info("Los 32 cupos están ocupados. Elimina un integrante para liberar un cupo.");
  }

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <HeartPulse className="size-5" />
            </div>
            <div>
              <p className="font-display text-xl font-semibold leading-none">MARINO ID</p>
              <p className="mt-1 hidden text-[10px] font-semibold tracking-widest text-muted-foreground sm:block">TU SALUD EN MIS MANOS</p>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-3">
            <span className="hidden max-w-52 truncate text-sm text-muted-foreground md:block">{userEmail}</span>
            <Link to="/menu" className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium hover:bg-accent">
              Menú
            </Link>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Personas</p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Tu salón, de un vistazo</h1>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">Selecciona un cupo para ver su ficha o registrar un estudiante.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button className="rounded-xl" onClick={agregarIntegrante}>
              <UserPlus /> Agregar integrante
            </Button>
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => void queryClient.invalidateQueries({ queryKey: ["cupos"] })}
              disabled={isRefetching}
            >
              <RefreshCw className={cn(isRefetching && "animate-spin")} /> Actualizar
            </Button>
          </div>
        </section>

        <section className="mt-7 grid grid-cols-3 gap-3" aria-label="Resumen del salón">
          <div className="rounded-2xl border bg-card p-3.5 shadow-xs sm:p-5">
            <div className="flex items-center gap-2 text-available-foreground">
              <CheckCircle2 className="size-4" />
              <span className="hidden text-xs font-semibold sm:inline">Disponibles</span>
            </div>
            <p className="mt-3 font-display text-3xl font-semibold sm:text-4xl">{resumen.disponibles}</p>
            <p className="mt-1 text-[10px] text-muted-foreground sm:hidden">Disponibles</p>
            <p className="mt-1 hidden text-xs text-muted-foreground sm:block">Listos para asignar</p>
          </div>
          <div className="rounded-2xl border bg-card p-3.5 shadow-xs sm:p-5">
            <div className="flex items-center gap-2 text-occupied-foreground">
              <Users className="size-4" />
              <span className="hidden text-xs font-semibold sm:inline">Ocupados</span>
            </div>
            <p className="mt-3 font-display text-3xl font-semibold sm:text-4xl">{resumen.ocupados}</p>
            <p className="mt-1 text-[10px] text-muted-foreground sm:hidden">Ocupados</p>
            <p className="mt-1 hidden text-xs text-muted-foreground sm:block">Estudiantes activos</p>
          </div>
          <div className="rounded-2xl border bg-card p-3.5 shadow-xs sm:p-5">
            <div className="flex items-center gap-2 text-pending-foreground">
              <Clock className="size-4" />
              <span className="hidden text-xs font-semibold sm:inline">Pagos pendientes</span>
            </div>
            <p className="mt-3 font-display text-3xl font-semibold sm:text-4xl">{resumen.pendientes}</p>
            <p className="mt-1 text-[10px] text-muted-foreground sm:hidden">Pendientes</p>
            <p className="mt-1 hidden text-xs text-muted-foreground sm:block">Requieren seguimiento</p>
          </div>
        </section>

        <section className="mt-8 rounded-3xl border bg-card p-4 shadow-soft sm:p-6 lg:p-8">
          <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold">Mapa de cupos</h2>
              <p className="mt-1 text-xs text-muted-foreground">{cupos.length} registros cargados desde Supabase</p>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-available" />Disponible</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-occupied" />Ocupado</span>
              {resumen.reservados > 0 && <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-pending" />Reservado</span>}
            </div>
          </div>

          <div className="mt-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={busqueda}
                onChange={(event) => setBusqueda(event.target.value)}
                placeholder="Buscar por nombre, apellido, identificación o código (S1)"
                aria-label="Buscar integrantes"
                className="h-11 rounded-xl pl-10"
              />
            </div>
            {buscando && (
              <p className="mt-2 text-xs text-muted-foreground" role="status">
                {visibles.length === 1 ? "1 integrante encontrado" : `${visibles.length} integrantes encontrados`}
              </p>
            )}
          </div>

          {buscando && visibles.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed p-8 text-center">
              <p className="font-semibold">Ningún integrante coincide con «{busqueda.trim()}»</p>
              <p className="mt-1 text-sm text-muted-foreground">Revisa el nombre, la identificación o el código.</p>
              <Button variant="outline" className="mt-4 rounded-xl" onClick={() => setBusqueda("")}>
                Ver todos los cupos
              </Button>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-4 gap-2.5 sm:grid-cols-6 sm:gap-3 lg:grid-cols-8">
              {visibles.map((cupo) => (
                <CupoCard key={cupo.id} cupo={cupo} onSelect={setSeleccionado} />
              ))}
            </div>
          )}
        </section>
      </main>

      <CupoDialog cupo={seleccionado} onClose={() => setSeleccionado(null)} />
    </div>
  );
}
