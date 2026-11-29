import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { camposEstudiante, estudianteSchema, pagoSchema, PAGOS_POR_PAGINA } from "@/lib/estudiantes-schema";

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