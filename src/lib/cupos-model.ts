import type { Tables } from "@/integrations/supabase/types";

export type Cupo = Tables<"estudiantes">;

export function pagoAlDia(estadoPago: string | null): boolean {
  const normalizado = (estadoPago ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  return normalizado === "al dia" || normalizado === "pago" || normalizado === "pagado";
}

export function resumenCupos(
  cupos: Array<Pick<Cupo, "estado_cupo" | "estado_pago">>,
): { disponibles: number; ocupados: number; reservados: number; pendientes: number } {
  return cupos.reduce(
    (resumen, cupo) => {
      if (cupo.estado_cupo === "disponible") resumen.disponibles += 1;
      if (cupo.estado_cupo === "ocupado") {
        resumen.ocupados += 1;
        if (!pagoAlDia(cupo.estado_pago)) resumen.pendientes += 1;
      }
      if (cupo.estado_cupo === "reservado") resumen.reservados += 1;
      return resumen;
    },
    { disponibles: 0, ocupados: 0, reservados: 0, pendientes: 0 },
  );
}
