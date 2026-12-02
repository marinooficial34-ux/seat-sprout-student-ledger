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

export function codigoIntegrante(numeroCupo: number | null): string {
  return numeroCupo === null ? "" : `S${numeroCupo}`;
}

function normalizar(texto: string | null): string {
  return (texto ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function soloAlfanumerico(texto: string): string {
  return texto.replace(/[^a-z0-9]/g, "");
}

/** Sin consulta devuelve todos los cupos; con consulta, solo los integrantes que coinciden. */
export function buscarIntegrantes<
  T extends Pick<Cupo, "estado_cupo" | "nombre" | "documento" | "numero_cupo">,
>(cupos: T[], consulta: string): T[] {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return cupos;

  return cupos.filter((cupo) => {
    if (cupo.estado_cupo !== "ocupado") return false;
    const nombre = normalizar(cupo.nombre);
    const documento = soloAlfanumerico(normalizar(cupo.documento));
    const codigo = codigoIntegrante(cupo.numero_cupo).toLowerCase();

    return palabras.every((palabra) => {
      if (/^s\d+$/.test(palabra)) return palabra === codigo;
      const compacta = soloAlfanumerico(palabra);
      return nombre.includes(palabra) || (compacta !== "" && documento.includes(compacta));
    });
  });
}
