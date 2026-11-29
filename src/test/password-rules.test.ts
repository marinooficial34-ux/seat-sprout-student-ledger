import { describe, expect, it } from "vitest";

import { PASSWORD_MIN_LENGTH, validarNuevaPassword } from "@/lib/password-rules";

describe("validarNuevaPassword", () => {
  it("rechaza contraseñas más cortas que el mínimo de 8 caracteres", () => {
    expect(validarNuevaPassword("abc123", "abc123")).toBe(
      `La nueva contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`,
    );
  });

  it("rechaza cuando la confirmación es distinta", () => {
    expect(validarNuevaPassword("salon32clave", "salon32clavE")).toBe("Las contraseñas no coinciden.");
  });

  it("acepta una contraseña de 8 caracteres confirmada igual", () => {
    expect(validarNuevaPassword("salon32x", "salon32x")).toBeNull();
  });
});
