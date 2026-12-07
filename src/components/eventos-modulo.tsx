import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Clock, Loader2, MapPin, Pencil, Plus, Users } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { codigoIntegrante } from "@/lib/cupos-model";
import {
  archivarEvento, cuentasQuery, eventosQuery, formatoFecha, guardarEvento, hora, hoy, nombreCuenta, type Evento,
} from "@/lib/modulos";

interface ResponsableForm { user_id: string; responsabilidad: string }
interface Formulario {
  id: string | null;
  actividadResponsablesId: string | null;
  nombre: string;
  descripcion: string;
  fecha: string;
  hora: string;
  lugar: string;
  publicado: boolean;
  responsables: ResponsableForm[];
}

const formularioDe = (evento: Evento | null): Formulario => {
  const organizacion = evento?.actividades.find((actividad) => actividad.tipo === "logistica") ?? null;
  return {
    id: evento?.id ?? null,
    actividadResponsablesId: organizacion?.id ?? null,
    nombre: evento?.nombre ?? "",
    descripcion: evento?.descripcion ?? "",
    fecha: evento?.fecha ?? hoy(),
    hora: hora(evento?.hora ?? null),
    lugar: evento?.lugar ?? "",
    publicado: evento?.publicado ?? true,
    responsables: organizacion?.actividad_asignaciones.map((asignacion) => ({
      user_id: asignacion.user_id, responsabilidad: asignacion.responsabilidad ?? "",
    })) ?? [],
  };
};

export function EventosModulo({ esAdmin }: { esAdmin: boolean }) {
  const queryClient = useQueryClient();
  const eventos = useQuery(eventosQuery);
  const cuentas = useQuery({ ...cuentasQuery, enabled: esAdmin });
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [accion, setAccion] = useState<{ evento: Evento; archivar: boolean } | null>(null);
  const cuentasLista = cuentas.data?.cuentas ?? [];
  const estudiantes = cuentasLista.filter((cuenta) => !cuenta.esAdmin);
  const nombres = new Map(cuentasLista.map((cuenta) => [cuenta.id, nombreCuenta(cuenta)]));
  const refrescar = () => {
    void queryClient.invalidateQueries({ queryKey: ["eventos"] });
    void queryClient.invalidateQueries({ queryKey: ["actividades", "logistica"] });
  };

  const guardar = useMutation({
    mutationFn: (datos: Formulario) => guardarEvento({
      id: datos.id,
      actividadResponsablesId: datos.actividadResponsablesId,
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion.trim() || null,
      fecha: datos.fecha,
      hora: datos.hora || null,
      lugar: datos.lugar.trim() || null,
      publicado: datos.publicado,
      responsables: datos.responsables.map((responsable) => ({
        user_id: responsable.user_id, responsabilidad: responsable.responsabilidad.trim() || null,
      })),
    }),
    onSuccess: () => {
      toast.success("Evento guardado.");
      setFormulario(null);
    },
    onError: (error) => toast.error(error.message),
    onSettled: refrescar,
  });
  const cambiarEstado = useMutation({
    mutationFn: ({ id, archivar }: { id: string; archivar: boolean }) => archivarEvento(id, archivar),
    onSuccess: (_, datos) => toast.success(datos.archivar ? "Evento cancelado o archivado." : "Evento reactivado."),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setAccion(null);
      refrescar();
    },
  });

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (formulario) guardar.mutate(formulario);
  }
  const cambiar = (cambios: Partial<Formulario>) => setFormulario((actual) => actual ? { ...actual, ...cambios } : actual);
  const cambiarResponsable = (userId: string, seleccionado: boolean) => {
    if (!formulario) return;
    cambiar({ responsables: seleccionado
      ? [...formulario.responsables, { user_id: userId, responsabilidad: "" }]
      : formulario.responsables.filter((responsable) => responsable.user_id !== userId) });
  };

  const lista = eventos.data ?? [];
  const activos = lista.filter((evento) => !evento.archivado);
  const proximos = activos.filter((evento) => evento.fecha >= hoy());
  const realizados = activos.filter((evento) => evento.fecha < hoy()).reverse();
  const cancelados = lista.filter((evento) => evento.archivado).reverse();

  const tarjeta = (evento: Evento) => {
    const asignaciones = evento.actividades.filter((actividad) => actividad.tipo === "logistica")
      .flatMap((actividad) => actividad.actividad_asignaciones);
    return (
      <li key={evento.id} className="rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-xl font-semibold leading-tight">{evento.nombre}</h3>
            {evento.lugar && <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="size-4 shrink-0" /> {evento.lugar}</p>}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {evento.archivado && <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">Cancelado / archivado</span>}
            {esAdmin && !evento.publicado && <span className="rounded-full bg-pending-soft px-2.5 py-1 text-[11px] font-semibold text-pending-foreground">Oculto</span>}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <span className="flex items-center gap-1.5 font-medium"><CalendarDays className="size-4 text-primary" /> {formatoFecha(evento.fecha)}</span>
          <span className="flex items-center gap-1.5"><Clock className="size-4 text-primary" /> {hora(evento.hora) || "Sin hora definida"}</span>
        </div>
        {evento.descripcion && <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{evento.descripcion}</p>}
        {asignaciones.length > 0 && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-muted p-3 text-sm">
            <Users className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="min-w-0 space-y-1">
              {asignaciones.map((asignacion, indice) => (
                <p key={`${asignacion.user_id}-${indice}`}>
                  <span className="font-medium">{esAdmin ? nombres.get(asignacion.user_id) ?? "Responsable" : "Tu responsabilidad"}</span>
                  {asignacion.responsabilidad && <span className="block text-muted-foreground">{asignacion.responsabilidad}</span>}
                </p>
              ))}
            </div>
          </div>
        )}
        {esAdmin && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setFormulario(formularioDe(evento))}><Pencil /> Editar</Button>
            <Button
              variant="outline" size="sm" className={evento.archivado ? "" : "text-destructive"}
              onClick={() => setAccion({ evento, archivar: !evento.archivado })}
            >
              {evento.archivado ? "Reactivar" : evento.fecha < hoy() ? "Archivar" : "Cancelar evento"}
            </Button>
          </div>
        )}
      </li>
    );
  };

  const seccion = (titulo: string, elementos: Evento[]) => elementos.length > 0 && (
    <section className="mt-8">
      <h2 className="font-display text-2xl font-semibold">{titulo} ({elementos.length})</h2>
      <ul className="mt-3 grid gap-3 md:grid-cols-2">{elementos.map(tarjeta)}</ul>
    </section>
  );

  return (
    <div className="min-h-dvh bg-background">
      <AppHeader />
      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Eventos</p>
        <div className="mt-2 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div>
            <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Eventos institucionales</h1>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              {esAdmin ? "Organiza eventos, responsables y su publicación durante todo el año." : "Consulta los eventos publicados y tus responsabilidades."}
            </p>
          </div>
          {esAdmin && <Button className="rounded-xl" onClick={() => setFormulario(formularioDe(null))}><Plus /> Nuevo evento</Button>}
        </div>

        {eventos.isPending ? (
          <p className="mt-10 flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>
        ) : eventos.isError ? (
          <div className="mt-10 text-center" role="alert">
            <p className="text-muted-foreground">No pudimos cargar los eventos.</p>
            <Button className="mt-4" onClick={() => void eventos.refetch()}>Intentar de nuevo</Button>
          </div>
        ) : lista.length === 0 ? (
          <p className="mt-10 rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
            {esAdmin ? "Todavía no hay eventos. Crea el primero." : "Todavía no hay eventos publicados."}
          </p>
        ) : (
          <>{seccion("Próximos", proximos)}{seccion("Realizados", realizados)}{seccion("Cancelados o archivados", cancelados)}</>
        )}
      </main>

      <Dialog open={formulario !== null} onOpenChange={(abierto) => !abierto && setFormulario(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{formulario?.id ? "Editar evento" : "Nuevo evento"}</DialogTitle>
            <DialogDescription>Registra el evento y asigna sus responsables.</DialogDescription>
          </DialogHeader>
          {formulario && (
            <form onSubmit={enviar} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="evento-nombre">Nombre</Label>
                <Input id="evento-nombre" required maxLength={160} value={formulario.nombre} onChange={(event) => cambiar({ nombre: event.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="evento-descripcion">Descripción</Label>
                <Textarea id="evento-descripcion" rows={3} maxLength={1000} value={formulario.descripcion} onChange={(event) => cambiar({ descripcion: event.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="evento-fecha">Fecha</Label>
                  <Input id="evento-fecha" type="date" required value={formulario.fecha} onChange={(event) => cambiar({ fecha: event.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="evento-hora">Hora</Label>
                  <Input id="evento-hora" type="time" value={formulario.hora} onChange={(event) => cambiar({ hora: event.target.value })} />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="evento-lugar">Lugar</Label>
                <Input id="evento-lugar" maxLength={160} value={formulario.lugar} onChange={(event) => cambiar({ lugar: event.target.value })} />
              </div>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Responsables ({formulario.responsables.length})</legend>
                {cuentas.isPending ? <p className="text-sm text-muted-foreground">Cargando cuentas…</p> : estudiantes.length === 0 ? (
                  <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">Primero crea cuentas de estudiantes para asignar responsables.</p>
                ) : (
                  <ul className="max-h-60 divide-y overflow-y-auto rounded-xl border">
                    {estudiantes.map((cuenta) => {
                      const responsable = formulario.responsables.find((fila) => fila.user_id === cuenta.id);
                      return (
                        <li key={cuenta.id} className="px-3 py-2.5">
                          <label className="flex cursor-pointer items-center gap-3 text-sm">
                            <input type="checkbox" className="size-4 shrink-0 accent-primary" checked={responsable !== undefined} onChange={(event) => cambiarResponsable(cuenta.id, event.target.checked)} />
                            <span className="min-w-0 flex-1 truncate">{nombreCuenta(cuenta)}</span>
                            {cuenta.cupo?.numero_cupo != null && <span className="rounded-lg bg-muted px-2 py-0.5 text-xs font-semibold">{codigoIntegrante(cuenta.cupo.numero_cupo)}</span>}
                          </label>
                          {responsable && <Input
                            className="mt-2" maxLength={240} value={responsable.responsabilidad}
                            aria-label={`Responsabilidad de ${nombreCuenta(cuenta)}`} placeholder="Puesto o responsabilidad"
                            onChange={(event) => cambiar({ responsables: formulario.responsables.map((fila) => fila.user_id === cuenta.id ? { ...fila, responsabilidad: event.target.value } : fila) })}
                          />}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </fieldset>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-muted p-3 text-sm">
                <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary" checked={formulario.publicado} onChange={(event) => cambiar({ publicado: event.target.checked })} />
                <span><span className="font-medium">Publicar para los estudiantes</span><span className="block text-muted-foreground">Podrán consultar el evento y sus asignaciones.</span></span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" variant="outline" onClick={() => setFormulario(null)}>Cancelar</Button>
                <Button type="submit" disabled={guardar.isPending}>{guardar.isPending && <Loader2 className="animate-spin" />} Guardar evento</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={accion !== null} onOpenChange={(abierto) => !abierto && setAccion(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{accion?.archivar ? "¿Cancelar o archivar este evento?" : "¿Reactivar este evento?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {accion?.archivar
                ? `«${accion.evento.nombre}» dejará de aparecer como activo para los estudiantes. Sus datos y asignaciones se conservan.`
                : `«${accion?.evento.nombre}» volverá a la lista de eventos activos según su estado de publicación.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction disabled={cambiarEstado.isPending} onClick={() => accion && cambiarEstado.mutate({ id: accion.evento.id, archivar: accion.archivar })}>Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
