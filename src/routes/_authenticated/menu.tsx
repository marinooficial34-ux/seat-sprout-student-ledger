import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  Bell,
  CalendarClock,
  CalendarDays,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  Truck,
  UserCircle,
  Users,
  type LucideIcon,
} from "lucide-react";

import { AppHeader } from "@/components/app-header";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/menu")({
  head: () => ({
    meta: [
      { title: "Menú principal | MARINO ID" },
      { name: "description", content: "Menú principal de MARINO ID con todos los módulos." },
      { property: "og:title", content: "Menú principal | MARINO ID" },
      { property: "og:description", content: "Menú principal de MARINO ID con todos los módulos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MenuPage,
});

interface Modulo {
  titulo: string;
  detalle: string;
  icono: LucideIcon;
  to: "/salon" | "/pagos" | "/cuenta" | "/rotaciones" | "/cronogramas" | "/cuentas" | null;
  soloAdmin?: boolean;
}

const MODULOS: Modulo[] = [
  { titulo: "Personas", detalle: "Los 32 cupos y sus fichas", icono: Users, to: "/salon" },
  { titulo: "Logística", detalle: "Puestos y responsabilidades", icono: Truck, to: null },
  { titulo: "Cronogramas", detalle: "Actividades y horarios", icono: CalendarClock, to: "/cronogramas" },
  { titulo: "Eventos", detalle: "Eventos institucionales", icono: CalendarDays, to: null },
  { titulo: "Pagos", detalle: "Quién está al día", icono: CreditCard, to: "/pagos", soloAdmin: true },
  { titulo: "Rotaciones", detalle: "Rotaciones hospitalarias", icono: RefreshCw, to: "/rotaciones" },
  { titulo: "Solicitudes", detalle: "Cambios de horario", icono: ArrowLeftRight, to: null },
  { titulo: "Avisos", detalle: "Notificaciones", icono: Bell, to: null },
  { titulo: "Cuentas y roles", detalle: "Accesos y permisos", icono: ShieldCheck, to: "/cuentas", soloAdmin: true },
  { titulo: "Mi cuenta", detalle: "Tus datos y contraseña", icono: UserCircle, to: "/cuenta" },
];

const TARJETA = "flex h-full flex-col gap-3 rounded-2xl border bg-card p-4 text-left shadow-soft sm:p-5";

function MenuPage() {
  const { esAdmin, userEmail } = Route.useRouteContext();
  const visibles = MODULOS.filter((modulo) => esAdmin || !modulo.soloAdmin);

  return (
    <div className="min-h-dvh bg-background">
      <AppHeader volver={false} />
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Menú principal</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">¿Qué quieres hacer hoy?</h1>
        <p className="mt-2 truncate text-sm text-muted-foreground sm:text-base">
          {esAdmin ? "Administración" : "Estudiante"}
          {userEmail ? ` · ${userEmail}` : ""}
        </p>

        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {visibles.map((modulo) => {
            const Icono = modulo.icono;
            const contenido = (
              <>
                <span className={cn("flex size-11 items-center justify-center rounded-xl", modulo.to ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                  <Icono className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-lg font-semibold leading-tight">{modulo.titulo}</span>
                  <span className="mt-1 block text-xs text-muted-foreground sm:text-sm">{modulo.detalle}</span>
                </span>
                {!modulo.to && (
                  <span className="mt-auto w-fit rounded-full bg-pending-soft px-2.5 py-1 text-[11px] font-semibold text-pending-foreground">Próximamente</span>
                )}
              </>
            );
            return (
              <li key={modulo.titulo}>
                {modulo.to ? (
                  <Link to={modulo.to} className={cn(TARJETA, "transition hover:-translate-y-0.5 hover:border-primary focus-visible:ring-3 focus-visible:ring-ring outline-hidden")}>
                    {contenido}
                  </Link>
                ) : (
                  <div className={cn(TARJETA, "opacity-75")} aria-disabled="true">
                    {contenido}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
