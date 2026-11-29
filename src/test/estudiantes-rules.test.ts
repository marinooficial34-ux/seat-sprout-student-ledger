import { describe, expect, it } from "vitest";
import { camposEstudiante, estudianteSchema, pagoSchema } from "@/lib/estudiantes-schema";
import { pagoAlDia, resumenCupos } from "@/lib/cupos-model";

const estudiante = {
  cupoId: "00000000-0000-4000-8000-000000000001", nombre: "Ana Pérez", documento: "12345",
  edad: null, telefono: null, grupo: null, cargo: null, estado_pago: "Pagado" as const,
};

describe("Edición sin alterar los cupos", () => {
  it("solo actualiza los datos del estudiante, nunca el número, estado o identificador del cupo", () => {
    const campos = camposEstudiante(estudianteSchema.parse({ ...estudiante, numero_cupo: 32, estado_cupo: "disponible", id: "otro" }));
    expect(campos).toEqual({ nombre: "Ana Pérez", documento: "12345", edad: null, telefono: null, grupo: null, cargo: null, estado_pago: "Pagado" });
  });
  it("conserva una fotografía existente si no se envía una nueva", () => {
    expect(camposEstudiante(estudiante)).not.toHaveProperty("foto_url");
  });
  it("permite pasar de Pendiente a Pagado y lo refleja como pago al día", () => {
    expect(estudianteSchema.parse({ ...estudiante, estado_pago: "Pendiente" }).estado_pago).toBe("Pendiente");
    expect(pagoAlDia(camposEstudiante(estudiante).estado_pago)).toBe(true);
    expect(resumenCupos([{ estado_cupo: "ocupado", estado_pago: "Pagado" }]).pendientes).toBe(0);
  });
  it("rechaza un estado de pago no permitido", () => {
    expect(estudianteSchema.safeParse({ ...estudiante, estado_pago: "otro" }).success).toBe(false);
  });
});

describe("Datos de pagos", () => {
  const pago = { id: estudiante.cupoId, estudiante_id: estudiante.cupoId, fecha: "2026-11-29", concepto: "Mensualidad", valor: 15000, estado: "pagado" };
  it("vincula el pago al estudiante indicado y conserva el importe", () => {
    expect(pagoSchema.parse(pago)).toEqual(pago);
  });
  it("rechaza importes nulos o negativos", () => {
    expect(pagoSchema.safeParse({ ...pago, valor: 0 }).success).toBe(false);
    expect(pagoSchema.safeParse({ ...pago, valor: -1 }).success).toBe(false);
  });
  it("rechaza fechas inexistentes", () => {
    expect(pagoSchema.safeParse({ ...pago, fecha: "2026-02-30" }).success).toBe(false);
  });
});