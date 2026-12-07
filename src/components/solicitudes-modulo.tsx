import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftRight, CalendarDays, Check, Loader2, Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppHeader } from "@/components/app-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  actividadesSolicitablesQuery, enviarSolicitudGeneral, errorHorario, formatoFecha, formatoMomento, hora, resolverSolicitud,
  rangoHoras, solicitarCambio, solicitudesQuery, type Solicitud,
} from "@/lib/modulos";
import { cn } from "@/lib/utils";

const SELECT = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring";

interface Formulario {
  tipo: "general" | "cambio";
  asunto: string;
  actividadId: string;
  motivo: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
}
const NUEVA: Formulario = { tipo: "general", asunto: "", actividadId: "", motivo: "", fecha: "", horaInicio: "", horaFin: "" };
interface Resolucion { solicitud: Solicitud; aprobar: boolean; respuesta: string }

export function SolicitudesModulo({ esAdmin }: { esAdmin: boolean }) {
  const queryClient = useQueryClient();
  const solicitudes = useQuery(solicitudesQuery);
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [resolucion, setResolucion] = useState<Resolucion | null>(null);
  const [filtro, setFiltro] = useState<"todas" | "pendientes">("todas");
  const actividades = useQuery({ ...actividadesSolicitablesQuery, enabled: !esAdmin && formulario?.tipo === "cambio" });
  const refrescar = () => {
    void queryClient.invalidateQueries({ queryKey: ["solicitudes"] });
    void queryClient.invalidateQueries({ queryKey: ["actividades"] });
    void queryClient.invalidateQueries({ queryKey: ["avisos"] });
  };

  const enviar = useMutation({
    mutationFn: async (datos: Formulario) => {
      if (datos.tipo === "general") {
        await enviarSolicitudGeneral(datos.asunto, datos.motivo, datos.fecha || null);
        return;
      }
      if (!datos.actividadId) throw new Error("Selecciona la actividad que quieres cambiar.");
      const motivoHorario = errorHorario(datos.horaInicio || null, datos.horaFin || null);
      if (motivoHorario) throw new Error(motivoHorario);
      await solicitarCambio(datos.actividadId, datos.motivo.trim(), {
        fecha: datos.fecha, hora_inicio: datos.horaInicio || null, hora_fin: datos.horaFin || null,
      });
    },
    onSuccess: () => {
      toast.success("Solicitud enviada para aprobación.");
      setFormulario(null);
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ["solicitudes"] }),
  });
  const resolver = useMutation({
    mutationFn: (datos: Resolucion) => resolverSolicitud(datos.solicitud.id, datos.aprobar, datos.respuesta.trim()),
    onSuccess: (mensaje) => {
      toast.success(mensaje);
      setResolucion(null);
    },
    onError: (error) => toast.error(error.message),
    onSettled: refrescar,
  });

  function enviarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (formulario) enviar.mutate(formulario);
  }
  function resolverFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (resolucion) resolver.mutate(resolucion);
  }
  const cambiar = (cambios: Partial<Formulario>) => setFormulario((actual) => actual ? { ...actual, ...cambios } : actual);
  const lista = (solicitudes.data ?? []).filter((solicitud) => filtro === "todas" || solicitud.estado === "pendiente");
  const pendientes = (solicitudes.data ?? []).filter((solicitud) => solicitud.estado === "pendiente").length;

  return (
    <div className="min-h-dvh bg-background">
      <AppHeader />
      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Solicitudes</p>
        <div className="mt-2 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div>
            <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Solicitudes institucionales</h1>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              {esAdmin ? "Revisa los motivos, aprueba o rechaza y deja una respuesta." : "Envía trámites generales o pide un cambio de horario; ningún cambio es oficial hasta aprobarse."}
            </p>
          </div>
          {!esAdmin && <Button className="rounded-xl" onClick={() => setFormulario(NUEVA)}><Plus /> Nueva solicitud</Button>}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-xl bg-muted p-1">
            <Button variant={filtro === "todas" ? "default" : "ghost"} size="sm" onClick={() => setFiltro("todas")}>Todas</Button>
            <Button variant={filtro === "pendientes" ? "default" : "ghost"} size="sm" onClick={() => setFiltro("pendientes")}>Pendientes ({pendientes})</Button>
          </div>
          <p className="text-sm text-muted-foreground">{lista.length} {lista.length === 1 ? "solicitud" : "solicitudes"}</p>
        </div>

        {solicitudes.isPending ? (
          <p className="mt-10 flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>
        ) : solicitudes.isError ? (
          <div className="mt-10 text-center" role="alert">
            <p className="text-muted-foreground">No pudimos cargar las solicitudes.</p>
            <Button className="mt-4" onClick={() => void solicitudes.refetch()}>Intentar de nuevo</Button>
          </div>
        ) : lista.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
            {filtro === "pendientes" ? "No hay solicitudes pendientes." : esAdmin ? "Todavía no se han recibido solicitudes." : "Todavía no has enviado solicitudes."}
          </p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {lista.map((solicitud) => {
              const titulo = solicitud.actividades?.titulo ?? solicitud.asunto ?? "Solicitud institucional";
              return (
                <li key={solicitud.id} className="rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-primary">
                        <ArrowLeftRight className="size-3.5" /> {solicitud.actividad_id ? "Cambio de horario" : "Trámite general"}
                      </p>
                      <h2 className="mt-1 font-display text-xl font-semibold leading-tight">{titulo}</h2>
                      {esAdmin && <p className="mt-1 text-sm text-muted-foreground">{solicitud.perfiles?.nombre || solicitud.perfiles?.email || "Estudiante"}</p>}
                    </div>
                    <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize",
                      solicitud.estado === "pendiente" && "bg-pending-soft text-pending-foreground",
                      solicitud.estado === "aprobada" && "bg-primary/10 text-primary",
                      solicitud.estado === "rechazada" && "bg-destructive/10 text-destructive")}>
                      {solicitud.estado}
                    </span>
                  </div>
                  {solicitud.actividades && (
                    <p className="mt-3 text-sm text-muted-foreground">
                      Horario actual: {formatoFecha(solicitud.actividades.fecha)}, {rangoHoras(solicitud.actividades.hora_inicio, solicitud.actividades.hora_fin)}
                    </p>
                  )}
                  {(solicitud.fecha_propuesta || solicitud.hora_inicio_propuesta || solicitud.hora_fin_propuesta) && (
                    <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm font-medium">
                      <CalendarDays className="size-4 text-primary" />
                      {solicitud.actividad_id ? "Propuesta: " : "Fecha indicada: "}
                      {solicitud.fecha_propuesta ? formatoFecha(solicitud.fecha_propuesta) : "Sin cambio de fecha"}
                      {(solicitud.hora_inicio_propuesta || solicitud.hora_fin_propuesta) && `, ${hora(solicitud.hora_inicio_propuesta) || "—"} – ${hora(solicitud.hora_fin_propuesta) || "—"}`}
                    </p>
                  )}
                  <div className="mt-3 rounded-xl bg-muted p-3 text-sm">
                    <p className="font-medium">Motivo</p>
                    <p className="mt-1 whitespace-pre-line text-muted-foreground">{solicitud.motivo}</p>
                  </div>
                  {solicitud.respuesta && (
                    <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
                      <p className="font-medium">Respuesta de administración</p>
                      <p className="mt-1 whitespace-pre-line text-muted-foreground">{solicitud.respuesta}</p>
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-muted-foreground">Enviada: {formatoMomento(solicitud.created_at)}{solicitud.resuelto_en ? ` · Resuelta: ${formatoMomento(solicitud.resuelto_en)}` : ""}</p>
                    {esAdmin && solicitud.estado === "pendiente" && (
                      <Button size="sm" onClick={() => setResolucion({ solicitud, aprobar: true, respuesta: "" })}>Revisar y resolver</Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <Dialog open={formulario !== null} onOpenChange={(abierto) => !abierto && setFormulario(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>Nueva solicitud</DialogTitle><DialogDescription>Administración la revisará antes de hacer cualquier cambio oficial.</DialogDescription></DialogHeader>
          {formulario && (
            <form onSubmit={enviarFormulario} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="solicitud-tipo">Tipo de solicitud</Label>
                <select id="solicitud-tipo" className={SELECT} value={formulario.tipo} onChange={(event) => cambiar({ tipo: event.target.value === "cambio" ? "cambio" : "general", actividadId: "", asunto: "", fecha: "", horaInicio: "", horaFin: "" })}>
                  <option value="general">Trámite general</option><option value="cambio">Cambio de horario</option>
                </select>
              </div>
              {formulario.tipo === "general" ? (
                <div className="grid gap-2"><Label htmlFor="solicitud-asunto">Asunto</Label><Input id="solicitud-asunto" required minLength={3} maxLength={160} value={formulario.asunto} onChange={(event) => cambiar({ asunto: event.target.value })} placeholder="Ej.: Actualización de documentos" /></div>
              ) : (
                <div className="grid gap-2">
                  <Label htmlFor="solicitud-actividad">Actividad</Label>
                  <select id="solicitud-actividad" className={SELECT} required value={formulario.actividadId} disabled={actividades.isPending} onChange={(event) => {
                    const actividad = actividades.data?.find((fila) => fila.id === event.target.value);
                    cambiar({ actividadId: event.target.value, fecha: actividad?.fecha ?? "", horaInicio: hora(actividad?.hora_inicio ?? null), horaFin: hora(actividad?.hora_fin ?? null) });
                  }}>
                    <option value="">{actividades.isPending ? "Cargando actividades…" : "Selecciona una actividad"}</option>
                    {(actividades.data ?? []).map((actividad) => <option key={actividad.id} value={actividad.id}>{actividad.titulo} · {formatoFecha(actividad.fecha)}</option>)}
                  </select>
                  {!actividades.isPending && actividades.data?.length === 0 && <p className="text-xs text-muted-foreground">No tienes actividades disponibles para solicitar un cambio.</p>}
                </div>
              )}
              <div className="grid gap-2"><Label htmlFor="solicitud-fecha">{formulario.tipo === "general" ? "Fecha relacionada (opcional)" : "Fecha propuesta"}</Label><Input id="solicitud-fecha" type="date" required={formulario.tipo === "cambio"} value={formulario.fecha} onChange={(event) => cambiar({ fecha: event.target.value })} /></div>
              {formulario.tipo === "cambio" && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2"><Label htmlFor="solicitud-inicio">Entrada propuesta</Label><Input id="solicitud-inicio" type="time" value={formulario.horaInicio} onChange={(event) => cambiar({ horaInicio: event.target.value })} /></div>
                  <div className="grid gap-2"><Label htmlFor="solicitud-fin">Salida propuesta</Label><Input id="solicitud-fin" type="time" value={formulario.horaFin} onChange={(event) => cambiar({ horaFin: event.target.value })} /></div>
                </div>
              )}
              <div className="grid gap-2"><Label htmlFor="solicitud-motivo">Motivo</Label><Textarea id="solicitud-motivo" required minLength={5} maxLength={1200} rows={4} value={formulario.motivo} onChange={(event) => cambiar({ motivo: event.target.value })} placeholder="Explica con claridad lo que necesitas." /></div>
              <div className="grid grid-cols-2 gap-3"><Button type="button" variant="outline" onClick={() => setFormulario(null)}>Cancelar</Button><Button type="submit" disabled={enviar.isPending}>{enviar.isPending && <Loader2 className="animate-spin" />} Enviar solicitud</Button></div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={resolucion !== null} onOpenChange={(abierto) => !abierto && setResolucion(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Resolver solicitud</DialogTitle><DialogDescription>{resolucion?.solicitud.actividades?.titulo ?? resolucion?.solicitud.asunto}</DialogDescription></DialogHeader>
          {resolucion && (
            <form onSubmit={resolverFormulario} className="grid gap-4">
              <div className="grid gap-2"><Label htmlFor="resolucion-decision">Decisión</Label><select id="resolucion-decision" className={SELECT} value={resolucion.aprobar ? "aprobar" : "rechazar"} onChange={(event) => setResolucion({ ...resolucion, aprobar: event.target.value === "aprobar" })}><option value="aprobar">Aprobar</option><option value="rechazar">Rechazar</option></select></div>
              <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
                {resolucion.aprobar
                  ? resolucion.solicitud.actividad_id ? "Se aplicará la fecha y el horario propuestos a la actividad." : "La solicitud quedará aprobada; no modifica ninguna actividad."
                  : "La actividad no se modificará y el estudiante recibirá tu respuesta."}
              </p>
              <div className="grid gap-2"><Label htmlFor="resolucion-respuesta">Observaciones o respuesta (opcional)</Label><Textarea id="resolucion-respuesta" rows={4} maxLength={1000} value={resolucion.respuesta} onChange={(event) => setResolucion({ ...resolucion, respuesta: event.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3"><Button type="button" variant="outline" onClick={() => setResolucion(null)}>Cancelar</Button><Button type="submit" disabled={resolver.isPending}>{resolver.isPending ? <Loader2 className="animate-spin" /> : resolucion.aprobar ? <Check /> : <X />} Confirmar decisión</Button></div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
