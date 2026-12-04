import { z } from "zod";

export const MAX_ADMINISTRADORES = 2;

export const nuevaCuentaSchema = z.object({
  nombre: z.string().trim().min(3).max(120),
  email: z.string().trim().toLowerCase().pipe(z.email().max(200)),
  tipo: z.enum(["estudiante", "admin"]),
  cupoId: z.uuid().nullable(),
});
export type NuevaCuenta = z.infer<typeof nuevaCuentaSchema>;

export interface Actor {
  id: string;
  esAdmin: boolean;
  esPrincipal: boolean;
}
export interface Objetivo {
  id: string;
  esAdmin: boolean;
  esPrincipal: boolean;
}

/** Devuelve el motivo por el que no se puede crear la cuenta, o null si está permitido. */
export function motivoNoCrear(actor: Actor, tipo: NuevaCuenta["tipo"], administradoresActuales: number): string | null {
  if (!actor.esAdmin) return "Solo un administrador puede crear cuentas.";
  if (tipo === "admin") {
    if (!actor.esPrincipal) return "Solo Marino, el administrador principal, puede crear administradores.";
    if (administradoresActuales >= MAX_ADMINISTRADORES) return "Ya existen las dos cuentas administrativas permitidas.";
  }
  return null;
}

/** Suspender, restablecer acceso o contraseña, y quitar permisos de otra cuenta. */
export function motivoNoGestionar(actor: Actor, objetivo: Objetivo): string | null {
  if (!actor.esAdmin) return "Solo un administrador puede administrar cuentas.";
  if (actor.id === objetivo.id) return "No puedes aplicar esta acción sobre tu propia cuenta.";
  if (objetivo.esPrincipal) return "La cuenta del administrador principal no se puede modificar.";
  if (objetivo.esAdmin && !actor.esPrincipal) return "Solo el administrador principal puede modificar a otro administrador.";
  return null;
}

const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

/** Contraseña temporal aleatoria: se muestra una sola vez y nunca se guarda. */
export function generarPasswordTemporal(longitud = 14): string {
  const valores = new Uint32Array(longitud);
  crypto.getRandomValues(valores);
  return Array.from(valores, (valor) => ALFABETO[valor % ALFABETO.length]).join("");
}
