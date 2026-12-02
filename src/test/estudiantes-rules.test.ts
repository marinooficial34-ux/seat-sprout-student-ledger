import { describe, expect, it } from "vitest";
import { camposEstudiante, CUPO_VACIO, estudianteSchema, pagoSchema } from "@/lib/estudiantes-schema";
import { buscarIntegrantes, codigoIntegrante, pagoAlDia, resumenCupos } from "@/lib/cupos-model";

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
describe("Eliminar integrantes", () => {
  it("vacía los datos y deja el cupo disponible sin tocar su número ni su identificador", () => {
    expect(CUPO_VACIO).toEqual({
      nombre: null, edad: null, documento: null, grupo: null, cargo: null, telefono: null,
      foto_url: null, estado_pago: "Pendiente", estado_cupo: "disponible",
    });
    expect(CUPO_VACIO).not.toHaveProperty("numero_cupo");
    expect(CUPO_VACIO).not.toHaveProperty("id");
  });
});

describe("Buscador de integrantes", () => {
  const cupos = [
    { numero_cupo: 1, estado_cupo: "ocupado", nombre: "Ana María Pérez", documento: "1.234.567" },
    { numero_cupo: 2, estado_cupo: "ocupado", nombre: "José Gómez", documento: "98765" },
    { numero_cupo: 12, estado_cupo: "ocupado", nombre: "Luis Peña", documento: "55512" },
    { numero_cupo: 3, estado_cupo: "disponible", nombre: null, documento: null },
  ];
  const numeros = (consulta: string) => buscarIntegrantes(cupos, consulta).map((c) => c.numero_cupo);

  it("sin texto muestra todos los cupos", () => {
    expect(numeros("  ")).toEqual([1, 2, 12, 3]);
  });
  it("encuentra por nombre o apellido sin importar mayúsculas ni tildes", () => {
    expect(numeros("ana")).toEqual([1]);
    expect(numeros("PEREZ")).toEqual([1]);
    expect(numeros("gomez jose")).toEqual([2]);
  });
  it("encuentra por número de identificación con o sin puntos", () => {
    expect(numeros("1234567")).toEqual([1]);
    expect(numeros("987")).toEqual([2]);
  });
  it("encuentra por código exacto: S1 no trae a S12", () => {
    expect(numeros("s1")).toEqual([1]);
    expect(numeros("S12")).toEqual([12]);
    expect(codigoIntegrante(12)).toBe("S12");
  });
  it("no devuelve cupos vacíos ni coincidencias inexistentes", () => {
    expect(numeros("S3")).toEqual([]);
    expect(numeros("zzz")).toEqual([]);
  });
});
