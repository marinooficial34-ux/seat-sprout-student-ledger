import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export const TIPOS = ["cronograma", "logistica", "rotacion"] as const;
export type TipoActividad = (typeof TIPOS)[number];

export const TIPO_INFO: Record<TipoActividad, { titulo: string; uno: string; nuevo: string; cambiar: string; solicitar: string; ayuda: string }> = {
  cronograma: {
    titulo: "Cronogramas", uno: "actividad", nuevo: "Nueva actividad", cambiar: "Cambiar hora",
    solicitar: "Solicitar cambio de hora", ayuda: "Horarios y actividades oficiales.",
  },
  logistica: {
    titulo: "Logística", uno: "responsabilidad", nuevo: "Nueva responsabilidad", cambiar: "Cambiar hora",
    solicitar: "Solicitar cambio de hora", ayuda: "Puestos y responsabilidades de cada integrante.",
  },
  rotacion: {
    titulo: "Rotaciones", uno: "rotación", nuevo: "Nueva rotación", cambiar: "Cambiar rotación",
    solicitar: "Solicitar cambio de rotación", ayuda: "Turnos de rotación y sus cambios.",
  },
};

export function esTipo(valor: string): valor is TipoActividad {
  return (TIPOS as readonly string[]).includes(valor);
}

export function formatoFecha(fecha: string): string {
  return new Intl.DateTimeFormat("es", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
    .format(new Date(`${fecha.slice(0, 10)}T12:00:00`));
}
export function formatoMomento(momento: string): string {
  return new Intl.DateTimeFormat("es", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(momento));
}
export const hora = (valor: string | null) => (valor ? valor.slice(0, 5) : "");
export function rangoHoras(inicio: string | null, fin: string | null): string {
  if (!inicio && !fin) return "Sin hora definida";
  return fin && inicio ? `${hora(inicio)} – ${hora(fin)}` : hora(inicio ?? fin);
}
export const hoy = () => new Date().toLocaleDateString("en-CA");

/** Regla de horarios: la salida debe ser posterior a la entrada. */
export function errorHorario(inicio: string | null, fin: string | null): string | null {
  if (inicio && fin && hora(fin) <= hora(inicio)) return "La hora de salida debe ser posterior a la de entrada.";
  return null;
}

/** A quién se avisa de un cambio oficial: null significa todos. Lo no publicado no genera avisos. */
export function destinatariosAviso(actividad: { publicado: boolean; para_todos: boolean; actividad_asignaciones: { user_id: string }[] }): (string | null)[] {
  if (!actividad.publicado) return [];
  if (actividad.para_todos) return [null];
  return actividad.actividad_asignaciones.map((asignacion) => asignacion.user_id);
}

async function listarActividades(tipo: TipoActividad) {
  const { data, error } = await supabase.from("actividades")
    .select("*, actividad_asignaciones(id,user_id,responsabilidad)")
    .eq("tipo", tipo).order("fecha").order("hora_inicio");
  if (error) throw new Error("No pudimos cargar la información.");
  return data;
}
export type Actividad = Awaited<ReturnType<typeof listarActividades>>[number];
export const actividadesQuery = (tipo: TipoActividad) =>
  queryOptions({ queryKey: ["actividades", tipo], queryFn: () => listarActividades(tipo) });

export interface ActividadInput {
  id: string | null;
  tipo: TipoActividad;
  titulo: string;
  descripcion: string | null;
  fecha: string;
  hora_inicio: string | null;
  hora_fin: string | null;
  lugar: string | null;
  evento_id: string | null;
  publicado: boolean;
  para_todos: boolean;
  asignados: { user_id: string; responsabilidad: string | null }[];
}

export async function guardarActividad({ id, asignados, ...campos }: ActividadInput): Promise<void> {
  const mensaje = "No se guardó. Revisa tu autorización e inténtalo de nuevo.";
  let actividadId = id;
  if (actividadId) {
    const { error } = await supabase.from("actividades").update(campos).eq("id", actividadId);
    if (error) throw new Error(mensaje);
  } else {
    const { data, error } = await supabase.from("actividades").insert(campos).select("id").single();
    if (error || !data) throw new Error(mensaje);
    actividadId = data.id;
  }
  const { data: actuales, error } = await supabase.from("actividad_asignaciones").select("user_id").eq("actividad_id", actividadId);
  if (error) throw new Error("Se guardó, pero no pudimos actualizar los asignados.");
  const elegidos = new Set(asignados.map((asignado) => asignado.user_id));
  const quitar = actuales.map((fila) => fila.user_id).filter((userId) => !elegidos.has(userId));
  if (quitar.length > 0) {
    const { error: quitarError } = await supabase.from("actividad_asignaciones").delete().eq("actividad_id", actividadId).in("user_id", quitar);
    if (quitarError) throw new Error("Se guardó, pero no pudimos quitar algunos asignados.");
  }
  if (asignados.length > 0) {
    const filas = asignados.map((asignado) => ({ ...asignado, actividad_id: actividadId }));
    const { error: asignarError } = await supabase.from("actividad_asignaciones").upsert(filas, { onConflict: "actividad_id,user_id" });
    if (asignarError) throw new Error("Se guardó, pero no pudimos asignar a todos los integrantes.");
  }
}

export async function eliminarActividad(id: string): Promise<void> {
  const { data, error } = await supabase.from("actividades").delete().eq("id", id).select("id");
  if (error || data.length === 0) throw new Error("No se eliminó. Revisa tu autorización.");
}

export interface NuevoHorario {
  fecha: string;
  hora_inicio: string | null;
  hora_fin: string | null;
}

/** Cambio oficial hecho por un administrador; avisa a quienes corresponda. */
export async function cambiarHorario(actividad: Actividad, nuevo: NuevoHorario): Promise<void> {
  const { data, error } = await supabase.from("actividades").update(nuevo).eq("id", actividad.id).select("id");
  if (error || data.length === 0) throw new Error("No se cambió el horario. Revisa tu autorización.");
  const avisos = destinatariosAviso(actividad).map((userId) => ({
    titulo: actividad.tipo === "rotacion" ? "Cambio de rotación" : "Cambio de horario",
    mensaje: `«${actividad.titulo}» ahora es el ${formatoFecha(nuevo.fecha)}, ${rangoHoras(nuevo.hora_inicio, nuevo.hora_fin)}.`,
    user_id: userId,
  }));
  if (avisos.length > 0) await supabase.from("notificaciones").insert(avisos);
}

export async function solicitarCambio(actividadId: string, motivo: string, propuesta: NuevoHorario): Promise<void> {
  const { error } = await supabase.from("solicitudes_cambio").insert({
    actividad_id: actividadId, motivo,
    fecha_propuesta: propuesta.fecha, hora_inicio_propuesta: propuesta.hora_inicio, hora_fin_propuesta: propuesta.hora_fin,
  });
  if (error) throw new Error("No se envió la solicitud. Inténtalo de nuevo.");
}

export async function enviarSolicitudGeneral(asunto: string, motivo: string, fecha: string | null): Promise<void> {
  const { error } = await supabase.from("solicitudes_cambio").insert({
    asunto: asunto.trim(), motivo: motivo.trim(), fecha_propuesta: fecha,
  });
  if (error) throw new Error("No se envió la solicitud. Inténtalo de nuevo.");
}

async function listarActividadesSolicitables() {
  const { data, error } = await supabase.from("actividades")
    .select("id,tipo,titulo,fecha,hora_inicio,hora_fin")
    .order("fecha", { ascending: false }).order("hora_inicio", { ascending: false });
  if (error) throw new Error("No pudimos cargar las actividades.");
  return data;
}
export const actividadesSolicitablesQuery = queryOptions({
  queryKey: ["actividades-solicitables"], queryFn: listarActividadesSolicitables,
});

async function listarSolicitudes() {
  const { data, error } = await supabase.from("solicitudes_cambio")
    .select("*, actividades(titulo,tipo,fecha,hora_inicio,hora_fin), perfiles(nombre,email)")
    .order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error("No pudimos cargar las solicitudes.");
  return data;
}
export type Solicitud = Awaited<ReturnType<typeof listarSolicitudes>>[number];
export const solicitudesQuery = queryOptions({ queryKey: ["solicitudes"], queryFn: listarSolicitudes });

export async function resolverSolicitud(id: string, aprobar: boolean, respuesta: string): Promise<string> {
  const { data, error } = await supabase.rpc("resolver_solicitud", { p_id: id, p_aprobar: aprobar, p_respuesta: respuesta });
  if (error) throw new Error("No se pudo resolver la solicitud. Revisa tu autorización.");
  return data;
}

async function listarEventos() {
  const { data, error } = await supabase.from("eventos")
    .select("*, actividades(id,tipo,titulo,fecha,hora_inicio,hora_fin,publicado,para_todos,actividad_asignaciones(user_id,responsabilidad))")
    .order("fecha").order("hora");
  if (error) throw new Error("No pudimos cargar los eventos.");
  return data;
}
export type Evento = Awaited<ReturnType<typeof listarEventos>>[number];
export const eventosQuery = queryOptions({ queryKey: ["eventos"], queryFn: listarEventos });

export interface EventoInput {
  id: string | null;
  nombre: string;
  fecha: string;
  hora: string | null;
  lugar: string | null;
  descripcion: string | null;
  publicado: boolean;
  actividadResponsablesId: string | null;
  responsables: { user_id: string; responsabilidad: string | null }[];
}
export async function guardarEvento({ id, actividadResponsablesId, responsables, ...campos }: EventoInput): Promise<void> {
  const consulta = id
    ? supabase.from("eventos").update(campos).eq("id", id).select("id").single()
    : supabase.from("eventos").insert(campos).select("id").single();
  const { data, error } = await consulta;
  if (error || !data) throw new Error("No se guardó el evento. Revisa tu autorización.");

  if (actividadResponsablesId || responsables.length > 0) {
    try {
      await guardarActividad({
        id: actividadResponsablesId,
        tipo: "logistica",
        titulo: `Responsables · ${campos.nombre}`,
        descripcion: "Asignación institucional del evento.",
        fecha: campos.fecha,
        hora_inicio: campos.hora,
        hora_fin: null,
        lugar: campos.lugar,
        evento_id: data.id,
        publicado: campos.publicado,
        para_todos: false,
        asignados: responsables,
      });
    } catch {
      throw new Error("El evento se guardó, pero no se actualizaron todos los responsables. Ábrelo y vuelve a intentarlo.");
    }
  }
}
/** Los eventos no se borran: se cancelan o archivan para conservar su historial. */
export async function archivarEvento(id: string, archivado: boolean): Promise<void> {
  const { data, error } = await supabase.from("eventos").update({ archivado }).eq("id", id).select("id,publicado").single();
  if (error || !data) throw new Error("No se pudo actualizar el evento.");
  const { error: errorActividades } = await supabase.from("actividades")
    .update({ publicado: archivado ? false : data.publicado }).eq("evento_id", id);
  if (errorActividades) throw new Error("El evento cambió, pero no se actualizó la visibilidad de sus asignaciones.");
}

async function listarAvisos() {
  const [avisos, leidas] = await Promise.all([
    supabase.from("notificaciones").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("notificaciones_leidas").select("notificacion_id"),
  ]);
  if (avisos.error || leidas.error) throw new Error("No pudimos cargar los avisos.");
  const vistas = new Set(leidas.data.map((fila) => fila.notificacion_id));
  return avisos.data.map((aviso) => ({ ...aviso, leida: vistas.has(aviso.id) }));
}
export type Aviso = Awaited<ReturnType<typeof listarAvisos>>[number];
export const avisosQuery = queryOptions({ queryKey: ["avisos"], queryFn: listarAvisos });

/** Avisos sin leer dirigidos a esta cuenta (generales o personales), sin contar los que ella misma publicó. */
export function avisosSinLeer<T extends Pick<Aviso, "id" | "user_id" | "created_by" | "leida">>(avisos: T[], userId: string): T[] {
  return avisos.filter((aviso) => !aviso.leida && aviso.created_by !== userId && (aviso.user_id === null || aviso.user_id === userId));
}

export async function marcarLeidos(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await supabase.from("notificaciones_leidas")
    .upsert(ids.map((id) => ({ notificacion_id: id })), { onConflict: "notificacion_id,user_id", ignoreDuplicates: true });
  if (error) throw new Error("No se pudo marcar como leído.");
}
export async function publicarAviso(titulo: string, mensaje: string, userId: string | null): Promise<void> {
  const { error } = await supabase.from("notificaciones").insert({ titulo, mensaje, user_id: userId });
  if (error) throw new Error("No se publicó el aviso. Revisa tu autorización.");
}
export async function eliminarAviso(id: string): Promise<void> {
  const { data, error } = await supabase.from("notificaciones").delete().eq("id", id).select("id");
  if (error || data.length === 0) throw new Error("No se eliminó el aviso.");
}

async function listarCuentas() {
  const [perfiles, roles, cupos] = await Promise.all([
    supabase.from("perfiles").select("id,email,nombre,activo,debe_cambiar_password").order("nombre"),
    supabase.from("roles_usuario").select("user_id,role,principal"),
    supabase.from("estudiantes").select("id,numero_cupo,nombre,user_id,estado_cupo").order("numero_cupo"),
  ]);
  if (perfiles.error || roles.error || cupos.error) throw new Error("No pudimos cargar las cuentas.");
  const cuentas = perfiles.data.map((perfil) => {
    const propios = roles.data.filter((rol) => rol.user_id === perfil.id && rol.role === "admin");
    return {
      ...perfil,
      esAdmin: propios.length > 0,
      esPrincipal: propios.some((rol) => rol.principal),
      cupo: cupos.data.find((cupo) => cupo.user_id === perfil.id) ?? null,
    };
  });
  return { cuentas, cupos: cupos.data };
}
export type Cuenta = Awaited<ReturnType<typeof listarCuentas>>["cuentas"][number];
export const cuentasQuery = queryOptions({ queryKey: ["cuentas"], queryFn: listarCuentas });
export const nombreCuenta = (cuenta: { nombre: string | null; email: string }) => cuenta.nombre?.trim() || cuenta.email;

async function miCupo(userId: string) {
  const { data, error } = await supabase.from("estudiantes").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw new Error("No pudimos cargar tu información.");
  let foto: string | null = null;
  if (data?.foto_url) {
    const firmado = await supabase.storage.from("fotos-estudiantes").createSignedUrl(data.foto_url, 60 * 60);
    foto = firmado.data?.signedUrl ?? null;
  }
  return data ? { ...data, foto } : null;
}
export const miCupoQuery = (userId: string) => queryOptions({ queryKey: ["mi-cupo", userId], queryFn: () => miCupo(userId) });

async function listarHistorial() {
  const { data, error } = await supabase.from("historial").select("*").order("created_at", { ascending: false }).limit(60);
  if (error) throw new Error("No pudimos cargar el historial.");
  return data;
}
export const historialQuery = queryOptions({ queryKey: ["historial"], queryFn: listarHistorial });
