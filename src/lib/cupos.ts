import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Cupo } from "@/lib/cupos-model";

export interface RegistroEstudianteInput {
  cupoId: string;
  numeroCupo: number;
  nombre: string;
  edad: number;
  documento: string;
  grupo: string | null;
  cargo: string | null;
  telefono: string;
  estadoPago: string;
  foto: File | null;
}

export async function listarCupos(): Promise<Cupo[]> {
  const { data, error } = await supabase
    .from("estudiantes")
    .select("*")
    .order("numero_cupo", { ascending: true });

  if (error) throw new Error("No pudimos cargar los cupos. Inténtalo de nuevo.");
  return data;
}

export const cuposQueryOptions = queryOptions({
  queryKey: ["cupos"],
  queryFn: listarCupos,
});

async function liberarReserva(cupoId: string): Promise<void> {
  await supabase
    .from("estudiantes")
    .update({ estado_cupo: "disponible" })
    .eq("id", cupoId)
    .eq("estado_cupo", "reservado");
}

export async function subirFoto(foto: File, numeroCupo: number): Promise<string> {
  if (foto.size > 5 * 1024 * 1024) {
    throw new Error("La foto supera el límite de 5 MB.");
  }

  const extensiones: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  const extension = extensiones[foto.type];
  if (!extension) throw new Error("La foto debe ser JPG, PNG o WebP.");

  const path = `cupo-${numeroCupo}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from("fotos-estudiantes").upload(path, foto);
  if (error) throw new Error("No pudimos guardar la foto.");
  return path;
}

export async function registrarEstudiante(
  input: RegistroEstudianteInput,
): Promise<{ completo: boolean; advertencia: string | null }> {
  const { data: reserva, error: errorReserva } = await supabase.rpc("reservar_cupo", {
    p_numero: input.numeroCupo,
  });

  if (errorReserva) throw new Error("No pudimos reservar el cupo. Inténtalo de nuevo.");
  if (reserva !== "Cupo reservado correctamente") {
    throw new Error(reserva || "El cupo ya no está disponible.");
  }

  try {
    const { data: registro, error: errorRegistro } = await supabase.rpc("registrar_persona", {
      p_numero_cupo: input.numeroCupo,
      p_nombre: input.nombre,
      p_documento: input.documento,
      p_telefono: input.telefono,
    });

    if (errorRegistro) throw new Error("No pudimos registrar al estudiante.");
    if (registro !== "Persona registrada correctamente") {
      throw new Error(registro || "No pudimos registrar al estudiante.");
    }
  } catch (error) {
    await liberarReserva(input.cupoId);
    throw error;
  }

  let fotoUrl: string | null = null;
  let advertencia: string | null = null;

  if (input.foto) {
    try {
      fotoUrl = await subirFoto(input.foto, input.numeroCupo);
    } catch {
      advertencia = "El estudiante se registró, pero la foto no se pudo guardar.";
    }
  }

  const { error: errorDetalles } = await supabase
    .from("estudiantes")
    .update({
      edad: input.edad,
      grupo: input.grupo,
      cargo: input.cargo,
      estado_pago: input.estadoPago,
      ...(fotoUrl ? { foto_url: fotoUrl } : {}),
    })
    .eq("id", input.cupoId)
    .eq("estado_cupo", "ocupado");

  if (errorDetalles) {
    if (fotoUrl) await supabase.storage.from("fotos-estudiantes").remove([fotoUrl]);
    return {
      completo: false,
      advertencia:
        "El estudiante quedó registrado con sus datos básicos, pero no se pudieron guardar todos los detalles.",
    };
  }

  return { completo: advertencia === null, advertencia };
}
