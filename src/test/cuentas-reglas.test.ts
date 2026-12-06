import { describe, expect, it } from "vitest";

import { motivoNoCrear, motivoNoGestionar } from "@/lib/cuentas-reglas";
import { errorHorario } from "@/lib/modulos";

const principal = { id: "p", esAdmin: true, esPrincipal: true };
const segundo = { id: "s", esAdmin: true, esPrincipal: false };
const estudiante = { id: "e", esAdmin: false, esPrincipal: false };

describe("reglas de cuentas", () => {
  it("solo un administrador crea cuentas", () => {
    expect(motivoNoCrear(estudiante, "estudiante", 1)).not.toBeNull();
    expect(motivoNoCrear(segundo, "estudiante", 2)).toBeNull();
  });

  it("solo el principal crea administradores y nunca más de dos", () => {
    expect(motivoNoCrear(segundo, "admin", 1)).not.toBeNull();
    expect(motivoNoCrear(principal, "admin", 1)).toBeNull();
    expect(motivoNoCrear(principal, "admin", 2)).not.toBeNull();
  });

  it("nadie modifica la cuenta principal ni la propia", () => {
    expect(motivoNoGestionar(segundo, principal)).not.toBeNull();
    expect(motivoNoGestionar(principal, principal)).not.toBeNull();
  });

  it("solo el principal modifica a otro administrador; cualquiera de los dos a un estudiante", () => {
    expect(motivoNoGestionar(segundo, { ...segundo, id: "otro" })).not.toBeNull();
    expect(motivoNoGestionar(principal, segundo)).toBeNull();
    expect(motivoNoGestionar(segundo, estudiante)).toBeNull();
    expect(motivoNoGestionar(estudiante, { ...estudiante, id: "otro" })).not.toBeNull();
  });
});

describe("horario de rotaciones y actividades", () => {
  it("la salida debe ser posterior a la entrada", () => {
    expect(errorHorario("08:00", "07:00")).not.toBeNull();
    expect(errorHorario("08:00:00", "08:00")).not.toBeNull();
    expect(errorHorario("07:00", "13:00")).toBeNull();
    expect(errorHorario("07:00", null)).toBeNull();
  });
});
