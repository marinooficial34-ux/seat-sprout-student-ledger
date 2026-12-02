import { z } from "zod";

export const estudianteSchema = z.object({
  cupoId: z.uuid(),
  nombre: z.string().trim().min(1).max(120),
  documento: z.string().trim().max(40).nullable(),
  edad: z.number().int().min(1).max(120).nullable(),
  telefono: z.string().trim().max(30).nullable(),
  grupo: z.string().trim().max(60).nullable(),
  cargo: z.string().trim().max(80).nullable(),
  estado_pago: z.enum(["Pendiente", "Pagado"]),
  foto_url: z.string().regex(/^cupo-\d+\/[a-f0-9-]+\.(jpg|png|webp)$/).optional(),
});

export type EdicionEstudiante = z.infer<typeof estudianteSchema>;

export function camposEstudiante(input: EdicionEstudiante) {
  const { cupoId: _id, foto_url, ...campos } = estudianteSchema.parse(input);
  return { ...campos, ...(foto_url === undefined ? {} : { foto_url }) };
}

export const pagoSchema = z.object({
  id: z.uuid(),
  estudiante_id: z.uuid(),
  fecha: z.iso.date(),
  concepto: z.string().trim().min(1).max(200),
  valor: z.number().positive().finite().refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 0.000001),
  estado: z.enum(["pendiente", "pagado"]),
});

export type RegistroPago = z.infer<typeof pagoSchema>;
export const PAGOS_POR_PAGINA = 10;
/** Eliminar un integrante vacía sus datos y libera el cupo; la fila y su número nunca se tocan. */
export const CUPO_VACIO = {
  nombre: null,
  edad: null,
  documento: null,
  grupo: null,
  cargo: null,
  telefono: null,
  foto_url: null,
  estado_pago: "Pendiente",
  estado_cupo: "disponible",
} as const;
