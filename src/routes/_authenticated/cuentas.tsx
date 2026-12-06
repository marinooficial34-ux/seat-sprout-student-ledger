import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Copy, KeyRound, Loader2, ShieldCheck, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppHeader } from "@/components/app-header";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { codigoIntegrante } from "@/lib/cupos-model";
import { MAX_ADMINISTRADORES, motivoNoGestionar, type NuevaCuenta } from "@/lib/cuentas-reglas";
import {
  cambiarAccesoFn, crearCuentaFn, enlazarCupoFn, quitarAdministradorFn, restablecerPasswordFn,
} from "@/lib/cuentas.functions";
import { cuentasQuery, nombreCuenta, type Cuenta } from "@/lib/modulos";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/cuentas")({
  beforeLoad: ({ context }) => {
    if (!context.esAdmin) throw redirect({ to: "/menu", replace: true });
  },
  head: () => ({
    meta: [
      { title: "Cuentas y roles | MARINO ID" },
      { name: "description", content: "Cuentas de acceso y permisos de MARINO ID." },
      { property: "og:title", content: "Cuentas y roles | MARINO ID" },
      { property: "og:description", content: "Cuentas de acceso y permisos de MARINO ID." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CuentasPage,
});

const SELECT = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring";

interface Clave { email: string; password: string; nota: string | null }
interface Confirmacion { titulo: string; texto: string; boton: string; accion: () => void }

const NUEVA: NuevaCuenta = { nombre: "", email: "", tipo: "estudiante", cupoId: null };

function CuentasPage() {
  const { userId } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const consulta = useQuery(cuentasQuery);
  const [nueva, setNueva] = useState<NuevaCuenta | null>(null);
  const [clave, setClave] = useState<Clave | null>(null);
  const [confirmar, setConfirmar] = useState<Confirmacion | null>(null);

  const crear = useServerFn(crearCuentaFn);
  const cambiarAcceso = useServerFn(cambiarAccesoFn);
  const restablecer = useServerFn(restablecerPasswordFn);
  const quitarAdmin = useServerFn(quitarAdministradorFn);
  const enlazar = useServerFn(enlazarCupoFn);

  const alFallar = (error: Error) => toast.error(error.message || "No se pudo completar la acción.");
  // Cambian cuentas y cupos enlazados: se refresca todo lo que dependa de ellos.
  const refrescar = () => queryClient.invalidateQueries();

  const crearCuenta = useMutation({
    mutationFn: (datos: NuevaCuenta) => crear({ data: datos }),
    onSuccess: (resultado, datos) => {
      setNueva(null);
      setClave({
        email: datos.email.trim().toLowerCase(),
        password: resultado.passwordTemporal,
        nota: resultado.cupoEnlazado ? null : "La cuenta se creó, pero el cupo no se pudo enlazar. Enlázalo desde la lista.",
      });
    },
    onError: alFallar,
    onSettled: refrescar,
  });
  const nuevaClave = useMutation({
    mutationFn: (cuenta: Cuenta) => restablecer({ data: { userId: cuenta.id } }),
    onSuccess: (resultado, cuenta) => setClave({ email: cuenta.email, password: resultado.passwordTemporal, nota: null }),
    onError: alFallar,
    onSettled: refrescar,
  });
  const accion = useMutation({
    mutationFn: (tarea: () => Promise<unknown>) => tarea(),
    onSuccess: () => toast.success("Listo."),
    onError: alFallar,
    onSettled: refrescar,
  });

  const cuentas = consulta.data?.cuentas ?? [];
  const cupos = consulta.data?.cupos ?? [];
  const yo = cuentas.find((cuenta) => cuenta.id === userId);
  const actor = { id: userId, esAdmin: true, esPrincipal: yo?.esPrincipal ?? false };
  const administradores = cuentas.filter((cuenta) => cuenta.esAdmin).length;
  const puedeCrearAdmin = actor.esPrincipal && administradores < MAX_ADMINISTRADORES;
  const cuposSinCuenta = cupos.filter((cupo) => cupo.estado_cupo === "ocupado" && !cupo.user_id);
  const ocupado = accion.isPending || nuevaClave.isPending;

  function enviarNueva(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (nueva) crearCuenta.mutate(nueva);
  }

  return (
    <div className="min-h-dvh bg-background">
      <AppHeader />
      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Cuentas y roles</p>
        <div className="mt-2 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div className="min-w-0">
            <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Accesos y permisos</h1>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Cada persona entra con su propia cuenta. Los estudiantes solo ven su información.
            </p>
          </div>
          <Button className="rounded-xl" onClick={() => setNueva(NUEVA)}><UserPlus /> Crear cuenta</Button>
        </div>

        {consulta.isPending ? (
          <p className="mt-10 flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>
        ) : consulta.isError ? (
          <div className="mt-10 text-center" role="alert">
            <p className="text-muted-foreground">No pudimos cargar las cuentas.</p>
            <Button className="mt-4" onClick={() => void consulta.refetch()}>Intentar de nuevo</Button>
          </div>
        ) : (
          <ul className="mt-8 grid gap-3 md:grid-cols-2">
            {cuentas.map((cuenta) => {
              const bloqueo = motivoNoGestionar(actor, cuenta);
              const estado = !cuenta.activo ? "Suspendida" : cuenta.debe_cambiar_password ? "Contraseña temporal" : "Activa";
              const opciones = cupos.filter((cupo) => cupo.user_id === cuenta.id || (cupo.estado_cupo === "ocupado" && !cupo.user_id));
              return (
                <li key={cuenta.id} className="rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-xl font-semibold">{nombreCuenta(cuenta)}</h2>
                      <p className="truncate text-sm text-muted-foreground">{cuenta.email}</p>
                    </div>
                    <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold", estado === "Activa" ? "bg-primary/10 text-primary" : "bg-pending-soft text-pending-foreground")}>
                      {estado}
                    </span>
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-sm font-medium">
                    {cuenta.esAdmin && <ShieldCheck className="size-4 text-primary" />}
                    {cuenta.esPrincipal ? "Administrador principal" : cuenta.esAdmin ? "Administrador" : "Estudiante"}
                    {cuenta.id === userId && <span className="font-normal text-muted-foreground">· tu cuenta</span>}
                  </p>

                  {!cuenta.esAdmin && (
                    <div className="mt-3 grid gap-1.5">
                      <Label htmlFor={`cupo-${cuenta.id}`} className="text-xs text-muted-foreground">Ficha enlazada</Label>
                      <select
                        id={`cupo-${cuenta.id}`}
                        className={SELECT}
                        disabled={ocupado}
                        value={cuenta.cupo?.id ?? ""}
                        onChange={(event) => {
                          const cupoId = event.target.value || null;
                          accion.mutate(() => enlazar({ data: { userId: cuenta.id, cupoId } }));
                        }}
                      >
                        <option value="">Sin ficha enlazada</option>
                        {opciones.map((cupo) => (
                          <option key={cupo.id} value={cupo.id}>{codigoIntegrante(cupo.numero_cupo)} · {cupo.nombre ?? "Sin nombre"}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {bloqueo ? (
                    cuenta.id !== userId && <p className="mt-3 text-xs text-muted-foreground">{bloqueo}</p>
                  ) : (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        variant="outline" size="sm" disabled={ocupado}
                        onClick={() => setConfirmar(cuenta.activo
                          ? { titulo: "¿Suspender esta cuenta?", texto: `${nombreCuenta(cuenta)} no podrá entrar hasta que la actives de nuevo. Sus datos no se borran.`, boton: "Suspender", accion: () => accion.mutate(() => cambiarAcceso({ data: { userId: cuenta.id, activo: false } })) }
                          : { titulo: "¿Activar esta cuenta?", texto: `${nombreCuenta(cuenta)} podrá entrar a MARINO ID.`, boton: "Activar", accion: () => accion.mutate(() => cambiarAcceso({ data: { userId: cuenta.id, activo: true } })) })}
                      >
                        {cuenta.activo ? "Suspender" : "Activar"}
                      </Button>
                      <Button
                        variant="outline" size="sm" disabled={ocupado}
                        onClick={() => setConfirmar({ titulo: "¿Generar una contraseña temporal?", texto: `La contraseña actual de ${nombreCuenta(cuenta)} dejará de servir. Tendrá que crear una nueva al entrar.`, boton: "Generar", accion: () => nuevaClave.mutate(cuenta) })}
                      >
                        <KeyRound /> Nueva contraseña
                      </Button>
                      {cuenta.esAdmin && actor.esPrincipal && (
                        <Button
                          variant="outline" size="sm" className="text-destructive" disabled={ocupado}
                          onClick={() => setConfirmar({ titulo: "¿Quitar permisos de administrador?", texto: `${nombreCuenta(cuenta)} dejará de ser administrador y su cuenta quedará suspendida.`, boton: "Quitar permisos", accion: () => accion.mutate(() => quitarAdmin({ data: { userId: cuenta.id } })) })}
                        >
                          Quitar administrador
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <Dialog open={nueva !== null} onOpenChange={(abierto) => !abierto && setNueva(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Crear cuenta</DialogTitle>
            <DialogDescription>Se genera una contraseña temporal que la persona deberá cambiar en su primer ingreso.</DialogDescription>
          </DialogHeader>
          {nueva && (
            <form onSubmit={enviarNueva} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="cuenta-nombre">Nombre completo</Label>
                <Input id="cuenta-nombre" required minLength={3} maxLength={120} value={nueva.nombre} onChange={(event) => setNueva({ ...nueva, nombre: event.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cuenta-email">Correo electrónico</Label>
                <Input id="cuenta-email" type="email" required maxLength={200} value={nueva.email} onChange={(event) => setNueva({ ...nueva, email: event.target.value })} placeholder="persona@correo.com" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cuenta-tipo">Tipo de cuenta</Label>
                <select
                  id="cuenta-tipo" className={SELECT} value={nueva.tipo}
                  onChange={(event) => setNueva({ ...nueva, tipo: event.target.value === "admin" ? "admin" : "estudiante", cupoId: event.target.value === "admin" ? null : nueva.cupoId })}
                >
                  <option value="estudiante">Estudiante</option>
                  {puedeCrearAdmin && <option value="admin">Administrador</option>}
                </select>
                {!puedeCrearAdmin && (
                  <p className="text-xs text-muted-foreground">
                    {actor.esPrincipal ? "Ya existen las dos cuentas administrativas permitidas." : "Solo el administrador principal puede crear administradores."}
                  </p>
                )}
              </div>
              {nueva.tipo === "estudiante" && (
                <div className="grid gap-2">
                  <Label htmlFor="cuenta-cupo">Ficha del estudiante (opcional)</Label>
                  <select id="cuenta-cupo" className={SELECT} value={nueva.cupoId ?? ""} onChange={(event) => setNueva({ ...nueva, cupoId: event.target.value || null })}>
                    <option value="">Enlazar después</option>
                    {cuposSinCuenta.map((cupo) => (
                      <option key={cupo.id} value={cupo.id}>{codigoIntegrante(cupo.numero_cupo)} · {cupo.nombre ?? "Sin nombre"}</option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground">Al enlazarla, el estudiante verá únicamente su propia ficha.</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" variant="outline" onClick={() => setNueva(null)}>Cancelar</Button>
                <Button type="submit" disabled={crearCuenta.isPending}>{crearCuenta.isPending && <Loader2 className="animate-spin" />} Crear</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={clave !== null} onOpenChange={(abierto) => !abierto && setClave(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Contraseña temporal</DialogTitle>
            <DialogDescription>Cópiala ahora y entrégasela a la persona: no se volverá a mostrar.</DialogDescription>
          </DialogHeader>
          {clave && (
            <div className="grid gap-3">
              <p className="truncate text-sm text-muted-foreground">{clave.email}</p>
              <p className="select-all break-all rounded-xl bg-muted p-4 text-center font-mono text-lg font-semibold">{clave.password}</p>
              {clave.nota && <p className="text-sm text-pending-foreground">{clave.nota}</p>}
              <Button
                variant="outline"
                onClick={() => void navigator.clipboard.writeText(clave.password).then(() => toast.success("Copiada."), () => toast.error("No se pudo copiar. Selecciónala a mano."))}
              >
                <Copy /> Copiar
              </Button>
              <Button onClick={() => setClave(null)}>Ya la guardé</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmar !== null} onOpenChange={(abierto) => !abierto && setConfirmar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmar?.titulo}</AlertDialogTitle>
            <AlertDialogDescription>{confirmar?.texto}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirmar?.accion()}>{confirmar?.boton}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
