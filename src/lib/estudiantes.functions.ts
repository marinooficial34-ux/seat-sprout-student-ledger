import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { camposEstudiante, CUPO_VACIO, estudianteSchema, pagoSchema, PAGOS_POR_PAGINA } from "@/lib/estudiantes-schema";

export const actualizarEstudiante = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => estudianteSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: activo, error: accesoError } = await context.supabase.rpc("es_usuario_activo", { _user_id: context.userId });
    if (accesoError || !activo) throw new Error("Tu cuenta no está autorizada para editar estudiantes.");
    const { data: cupo, error: cupoError } = await context.supabase.from("estudiantes").select("numero_cupo").eq("id", data.cupoId).eq("estado_cupo", "ocupado").single();
    if (cupoError || !cupo) throw new Error("El estudiante ya no está disponible para editar.");
    if (data.foto_url && !data.foto_url.startsWith(`cupo-${cupo.numero_cupo}/`)) throw new Error("La fotografía no corresponde a este cupo.");
    const { data: estudiante, error } = await context.supabase.from("estudiantes")
      .update(camposEstudiante(data)).eq("id", data.cupoId).eq("estado_cupo", "ocupado").select("*").single();
    if (error || !estudiante) throw new Error("No se guardaron los cambios. Revisa tu autorización e inténtalo de nuevo.");
    return estudiante;
  });

export const listarPagos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ estudianteId: z.uuid(), pagina: z.number().int().min(0) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: activo, error: accesoError } = await context.supabase.rpc("es_usuario_activo", { _user_id: context.userId });
    if (accesoError || !activo) throw new Error("Tu cuenta no está autorizada para consultar pagos.");
    const desde = data.pagina * PAGOS_POR_PAGINA;
    const { data: pagos, count, error } = await context.supabase.from("pagos")
      .select("id,estudiante_id,fecha,concepto,valor,estado", { count: "exact" })
      .eq("estudiante_id", data.estudianteId).order("fecha", { ascending: false }).order("id", { ascending: false })
      .range(desde, desde + PAGOS_POR_PAGINA - 1);
    if (error) throw new Error("No pudimos cargar el historial de pagos.");
    return { pagos, total: count ?? 0 };
  });

export const registrarPago = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => pagoSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: activo, error: accesoError } = await context.supabase.rpc("es_usuario_activo", { _user_id: context.userId });
    if (accesoError || !activo) throw new Error("Tu cuenta no está autorizada para registrar pagos.");
    const { data: estudiante, error: estudianteError } = await context.supabase.from("estudiantes").select("id")
      .eq("id", data.estudiante_id).eq("estado_cupo", "ocupado").single();
    if (estudianteError || !estudiante) throw new Error("El estudiante ya no está disponible para registrar pagos.");
    const { data: pago, error } = await context.supabase.from("pagos").insert(data).select("*").single();
    if (error?.code === "23505") {
      const { data: existente } = await context.supabase.from("pagos").select("*").eq("id", data.id).single();
      if (existente && existente.estudiante_id === data.estudiante_id && existente.fecha === data.fecha && existente.concepto === data.concepto && Number(existente.valor) === data.valor && existente.estado === data.estado) return existente;
    }
    if (error || !pago) throw new Error("No se registró el pago. Revisa tu autorización e inténtalo de nuevo.");
    return pago;
  });
export const eliminarIntegrante = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ cupoId: z.uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: activo, error: accesoError } = await context.supabase.rpc("es_usuario_activo", { _user_id: context.userId });
    if (accesoError || !activo) throw new Error("Tu cuenta no está autorizada para eliminar integrantes.");
    const { data: cupo, error: cupoError } = await context.supabase.from("estudiantes").select("id,foto_url")
      .eq("id", data.cupoId).eq("estado_cupo", "ocupado").single();
    if (cupoError || !cupo) throw new Error("Este integrante ya no está registrado.");

    const contarPagos = async () => {
      const { count, error } = await context.supabase.from("pagos")
        .select("id", { count: "exact", head: true }).eq("estudiante_id", data.cupoId);
      if (error || count === null) throw new Error("No pudimos revisar los pagos del integrante.");
      return count;
    };

    // Los pagos quedarían unidos al cupo y aparecerían en el siguiente integrante: se quitan antes.
    if ((await contarPagos()) > 0) {
      const { data: esAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
      if (!esAdmin) throw new Error("Este integrante tiene pagos registrados. Solo el administrador puede eliminarlo.");
      const { error: pagosError } = await context.supabase.from("pagos").delete().eq("estudiante_id", data.cupoId);
      if (pagosError || (await contarPagos()) > 0) throw new Error("No se pudieron eliminar los pagos del integrante. No se borró nada más.");
    }

    const { data: liberado, error } = await context.supabase.from("estudiantes").update({ ...CUPO_VACIO })
      .eq("id", data.cupoId).eq("estado_cupo", "ocupado").select("id").single();
    if (error || !liberado) throw new Error("No se eliminó el integrante. Revisa tu autorización e inténtalo de nuevo.");
    return { id: liberado.id, fotoAnterior: cupo.foto_url };
  });
