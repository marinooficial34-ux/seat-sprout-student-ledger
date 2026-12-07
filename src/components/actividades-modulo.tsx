import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarDays, Clock, Loader2, MapPin, Pencil, Plus, Trash2, Users } from "lucide-react";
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
  actividadesQuery, cuentasQuery, eliminarActividad, errorHorario, formatoFecha, guardarActividad, hora, hoy,
  nombreCuenta, rangoHoras, type Actividad, type TipoActividad,
} from "@/lib/modulos";

// En una rotación el servicio se guarda como título y la institución como lugar: no hacen falta columnas nuevas.
const TEXTOS = {
  rotacion: {
    etiqueta: "Rotaciones", titulo: "Rotaciones hospitalarias", nuevo: "Nueva rotación", editar: "Editar rotación",
    campoTitulo: "Servicio", ejemploTitulo: "Urgencias", campoLugar: "Institución", ejemploLugar: "Hospital San José",
    campoDescripcion: "Observaciones", ayudaAdmin: "Crea las rotaciones y asigna a los estudiantes de cada una.",
    ayudaEstudiante: "Aquí aparecen solo las rotaciones que tienes asignadas.",
    vacioAdmin: "Todavía no hay rotaciones. Crea la primera.", vacioEstudiante: "Todavía no tienes rotaciones asignadas.",
  },
  cronograma: {
    etiqueta: "Cronogramas", titulo: "Cronograma de actividades", nuevo: "Nueva actividad", editar: "Editar actividad",
    campoTitulo: "Nombre de la actividad", ejemploTitulo: "Jornada de vacunación", campoLugar: "Lugar", ejemploLugar: "Auditorio",
    campoDescripcion: "Descripción", ayudaAdmin: "Crea las actividades y sus horarios.",
    ayudaEstudiante: "Actividades programadas para todos los integrantes.",
    vacioAdmin: "Todavía no hay actividades. Crea la primera.", vacioEstudiante: "Todavía no hay actividades publicadas.",
  },
  logistica: {
    etiqueta: "Logística", titulo: "Puestos y responsabilidades", nuevo: "Nueva asignación", editar: "Editar asignación",
    campoTitulo: "Puesto o responsabilidad", ejemploTitulo: "Control de asistencia", campoLugar: "Lugar o área", ejemploLugar: "Entrada principal",
    campoDescripcion: "Recursos y observaciones", ayudaAdmin: "Asigna puestos, responsables y los recursos que necesitan.",
    ayudaEstudiante: "Aquí aparecen los puestos y recursos que tienes asignados.",
    vacioAdmin: "Todavía no hay asignaciones. Crea la primera.", vacioEstudiante: "Todavía no tienes responsabilidades asignadas.",
  },
} as const;

interface AsignadoFormulario { user_id: string; responsabilidad: string }
interface Formulario {
  id: string | null;
  evento_id: string | null;
  titulo: string;
  lugar: string;
  descripcion: string;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  publicado: boolean;
  asignados: AsignadoFormulario[];
}

const formularioDe = (actividad: Actividad | null): Formulario => ({
  id: actividad?.id ?? null,
  evento_id: actividad?.evento_id ?? null,
  titulo: actividad?.titulo ?? "",
  lugar: actividad?.lugar ?? "",
  descripcion: actividad?.descripcion ?? "",
  fecha: actividad?.fecha ?? hoy(),
  hora_inicio: hora(actividad?.hora_inicio ?? null),
  hora_fin: hora(actividad?.hora_fin ?? null),
  publicado: actividad?.publicado ?? true,
  asignados: actividad?.actividad_asignaciones.map((asignacion) => ({
    user_id: asignacion.user_id, responsabilidad: asignacion.responsabilidad ?? "",
  })) ?? [],
});

export function ActividadesModulo({ tipo, esAdmin }: { tipo: TipoActividad; esAdmin: boolean }) {
  const textos = TEXTOS[tipo];
  const queryClient = useQueryClient();
  const actividades = useQuery(actividadesQuery(tipo));
  const cuentas = useQuery({ ...cuentasQuery, enabled: esAdmin && tipo !== "cronograma" });
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [porEliminar, setPorEliminar] = useState<Actividad | null>(null);

  const estudiantes = (cuentas.data?.cuentas ?? []).filter((cuenta) => !cuenta.esAdmin);
  const nombres = new Map((cuentas.data?.cuentas ?? []).map((cuenta) => [cuenta.id, nombreCuenta(cuenta)]));
  const refrescar = () => queryClient.invalidateQueries({ queryKey: ["actividades", tipo] });

  const guardar = useMutation({
    mutationFn: (datos: Formulario) => guardarActividad({
      id: datos.id,
      tipo,
      titulo: datos.titulo.trim(),
      descripcion: datos.descripcion.trim() || null,
      fecha: datos.fecha,
      hora_inicio: datos.hora_inicio || null,
      hora_fin: datos.hora_fin || null,
      lugar: datos.lugar.trim() || null,
      evento_id: datos.evento_id,
      publicado: datos.publicado,
      para_todos: tipo === "cronograma",
      asignados: tipo === "cronograma" ? [] : datos.asignados.map((asignado) => ({
        user_id: asignado.user_id, responsabilidad: asignado.responsabilidad.trim() || null,
      })),
    }),
    onSuccess: () => {
      toast.success("Guardado.");
      setFormulario(null);
    },
    onError: (error) => toast.error(error.message),
    onSettled: refrescar,
  });

  const eliminar = useMutation({
    mutationFn: (id: string) => eliminarActividad(id),
    onSuccess: () => toast.success("Eliminado."),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setPorEliminar(null);
      return refrescar();
    },
  });

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!formulario) return;
    const motivo = errorHorario(formulario.hora_inicio || null, formulario.hora_fin || null);
    if (motivo) {
      toast.error(motivo);
      return;
    }
    guardar.mutate(formulario);
  }

  const cambiar = (cambios: Partial<Formulario>) => setFormulario((actual) => (actual ? { ...actual, ...cambios } : actual));
  const cambiarAsignado = (userId: string, seleccionado: boolean) => {
    if (!formulario) return;
    cambiar({
      asignados: seleccionado
        ? [...formulario.asignados, { user_id: userId, responsabilidad: "" }]
        : formulario.asignados.filter((asignado) => asignado.user_id !== userId),
    });
  };
  const cambiarResponsabilidad = (userId: string, responsabilidad: string) => cambiar({
    asignados: formulario?.asignados.map((asignado) => asignado.user_id === userId ? { ...asignado, responsabilidad } : asignado) ?? [],
  });
  const lista = actividades.data ?? [];
  const proximas = lista.filter((actividad) => actividad.fecha >= hoy());
  const anteriores = lista.filter((actividad) => actividad.fecha < hoy()).reverse();

  const tarjeta = (actividad: Actividad) => (
    <li key={actividad.id} className="rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-xl font-semibold leading-tight">{actividad.titulo}</h3>
          {actividad.lugar && (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0" /> <span className="min-w-0 break-words">{actividad.lugar}</span>
            </p>
          )}
        </div>
        {esAdmin && !actividad.publicado && (
          <span className="rounded-full bg-pending-soft px-2.5 py-1 text-[11px] font-semibold text-pending-foreground">Oculta</span>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span className="flex items-center gap-1.5 font-medium"><CalendarDays className="size-4 text-primary" /> {formatoFecha(actividad.fecha)}</span>
        <span className="flex items-center gap-1.5"><Clock className="size-4 text-primary" /> {rangoHoras(actividad.hora_inicio, actividad.hora_fin)}</span>
      </div>
      {actividad.descripcion && <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{actividad.descripcion}</p>}
      {tipo !== "cronograma" && actividad.actividad_asignaciones.length > 0 && (
        <div className="mt-3 flex items-start gap-1.5 text-sm">
          <Users className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="min-w-0 space-y-1">
            {actividad.actividad_asignaciones.map((asignacion) => (
              <p key={asignacion.user_id}>
                <span className="font-medium">{esAdmin ? nombres.get(asignacion.user_id) ?? "Cuenta asignada" : "Tu asignación"}</span>
                {asignacion.responsabilidad && <span className="block text-muted-foreground">{asignacion.responsabilidad}</span>}
              </p>
            ))}
          </div>
        </div>
      )}
      {tipo !== "cronograma" && esAdmin && actividad.actividad_asignaciones.length === 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground"><Users className="size-4 text-primary" /> Sin estudiantes asignados</p>
      )}
      {esAdmin && (
        <div className="mt-4 flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setFormulario(formularioDe(actividad))}><Pencil /> Editar</Button>
          <Button variant="outline" size="sm" className="text-destructive" onClick={() => setPorEliminar(actividad)}><Trash2 /> Eliminar</Button>
        </div>
      )}
    </li>
  );

  return (
    <div className="min-h-dvh bg-background">
      <AppHeader />
      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">{textos.etiqueta}</p>
        <div className="mt-2 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div className="min-w-0">
            <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{textos.titulo}</h1>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">{esAdmin ? textos.ayudaAdmin : textos.ayudaEstudiante}</p>
          </div>
          {esAdmin && (
            <Button className="rounded-xl" onClick={() => setFormulario(formularioDe(null))}><Plus /> {textos.nuevo}</Button>
          )}
        </div>

        {actividades.isPending ? (
          <p className="mt-10 flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>
        ) : actividades.isError ? (
          <div className="mt-10 text-center" role="alert">
            <p className="text-muted-foreground">No pudimos cargar la información.</p>
            <Button className="mt-4" onClick={() => void actividades.refetch()}>Intentar de nuevo</Button>
          </div>
        ) : lista.length === 0 ? (
          <p className="mt-10 rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
            {esAdmin ? textos.vacioAdmin : textos.vacioEstudiante}
          </p>
        ) : (
          <>
            <h2 className="mt-8 font-display text-2xl font-semibold">Próximas ({proximas.length})</h2>
            {proximas.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No hay nada programado desde hoy.</p>
            ) : (
              <ul className="mt-3 grid gap-3 md:grid-cols-2">{proximas.map(tarjeta)}</ul>
            )}
            {anteriores.length > 0 && (
              <>
                <h2 className="mt-8 font-display text-2xl font-semibold">Anteriores ({anteriores.length})</h2>
                <ul className="mt-3 grid gap-3 opacity-80 md:grid-cols-2">{anteriores.map(tarjeta)}</ul>
              </>
            )}
          </>
        )}
      </main>

      <Dialog open={formulario !== null} onOpenChange={(abierto) => !abierto && setFormulario(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{formulario?.id ? textos.editar : textos.nuevo}</DialogTitle>
            <DialogDescription>Los cambios se guardan en la base de datos.</DialogDescription>
          </DialogHeader>
          {formulario && (
            <form onSubmit={enviar} className="grid gap-4">
              {tipo === "rotacion" && (
                <div className="grid gap-2">
                  <Label htmlFor="act-lugar">{textos.campoLugar}</Label>
                  <Input id="act-lugar" required maxLength={160} value={formulario.lugar} onChange={(event) => cambiar({ lugar: event.target.value })} placeholder={textos.ejemploLugar} />
                </div>
              )}
              <div className="grid gap-2">
                <Label htmlFor="act-titulo">{textos.campoTitulo}</Label>
                <Input id="act-titulo" required maxLength={160} value={formulario.titulo} onChange={(event) => cambiar({ titulo: event.target.value })} placeholder={textos.ejemploTitulo} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="act-fecha">Fecha</Label>
                <Input id="act-fecha" type="date" required value={formulario.fecha} onChange={(event) => cambiar({ fecha: event.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="act-inicio">Hora de entrada</Label>
                  <Input id="act-inicio" type="time" value={formulario.hora_inicio} onChange={(event) => cambiar({ hora_inicio: event.target.value })} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="act-fin">Hora de salida</Label>
                  <Input id="act-fin" type="time" value={formulario.hora_fin} onChange={(event) => cambiar({ hora_fin: event.target.value })} />
                </div>
              </div>
              {tipo !== "rotacion" && (
                <div className="grid gap-2">
                  <Label htmlFor="act-lugar">{textos.campoLugar}</Label>
                  <Input id="act-lugar" maxLength={160} value={formulario.lugar} onChange={(event) => cambiar({ lugar: event.target.value })} placeholder={textos.ejemploLugar} />
                </div>
              )}
              <div className="grid gap-2">
                <Label htmlFor="act-descripcion">{textos.campoDescripcion}</Label>
                <Textarea id="act-descripcion" maxLength={1000} rows={3} value={formulario.descripcion} onChange={(event) => cambiar({ descripcion: event.target.value })} />
              </div>

              {tipo !== "cronograma" && (
                <fieldset className="grid gap-2">
                  <legend className="text-sm font-medium">Estudiantes asignados ({formulario.asignados.length})</legend>
                  {cuentas.isPending ? (
                    <p className="text-sm text-muted-foreground">Cargando cuentas…</p>
                  ) : estudiantes.length === 0 ? (
                    <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
                      Aún no hay cuentas de estudiantes. Créalas en{" "}
                      <Link to="/cuentas" className="font-semibold text-primary underline-offset-4 hover:underline">Cuentas y roles</Link>{" "}
                      para poder asignarlas.
                    </p>
                  ) : (
                    <ul className="mt-1 max-h-64 divide-y overflow-y-auto rounded-xl border">
                      {estudiantes.map((cuenta) => {
                        const asignado = formulario.asignados.find((fila) => fila.user_id === cuenta.id);
                        return (
                          <li key={cuenta.id} className="px-3 py-2.5">
                            <label className="flex cursor-pointer items-center gap-3 text-sm">
                              <input
                                type="checkbox"
                                className="size-4 shrink-0 accent-primary"
                                checked={asignado !== undefined}
                                onChange={(event) => cambiarAsignado(cuenta.id, event.target.checked)}
                              />
                              <span className="min-w-0 flex-1 truncate">{nombreCuenta(cuenta)}</span>
                              {cuenta.cupo?.numero_cupo != null && (
                                <span className="shrink-0 rounded-lg bg-muted px-2 py-0.5 text-xs font-semibold">{codigoIntegrante(cuenta.cupo.numero_cupo)}</span>
                              )}
                            </label>
                            {tipo === "logistica" && asignado && (
                              <Input
                                className="mt-2" maxLength={240} value={asignado.responsabilidad}
                                aria-label={`Responsabilidad de ${nombreCuenta(cuenta)}`}
                                placeholder="Detalle de su responsabilidad"
                                onChange={(event) => cambiarResponsabilidad(cuenta.id, event.target.value)}
                              />
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </fieldset>
              )}

              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-muted p-3 text-sm">
                <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary" checked={formulario.publicado} onChange={(event) => cambiar({ publicado: event.target.checked })} />
                <span>
                  <span className="font-medium">Visible para los estudiantes</span>
                  <span className="block text-muted-foreground">
                    {tipo === "cronograma" ? "La ven todos los integrantes con cuenta." : "Solo la ven los estudiantes asignados."}
                  </span>
                </span>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <Button type="button" variant="outline" onClick={() => setFormulario(null)}>Cancelar</Button>
                <Button type="submit" disabled={guardar.isPending}>{guardar.isPending && <Loader2 className="animate-spin" />} Guardar</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={porEliminar !== null} onOpenChange={(abierto) => !abierto && setPorEliminar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar «{porEliminar?.titulo}»?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borra definitivamente junto con sus asignaciones. No afecta a los integrantes ni a sus cupos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => porEliminar && eliminar.mutate(porEliminar.id)}>Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
