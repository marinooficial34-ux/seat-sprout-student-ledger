import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { nuevaCuentaSchema } from "@/lib/cuentas-reglas";
import * as cuentas from "@/lib/cuentas.server";
import { PASSWORD_MIN_LENGTH } from "@/lib/password-rules";

const cuentaId = z.object({ userId: z.uuid() });

async function administrador(userId: string) {
  const actor = await cuentas.actorDe(userId);
  if (!actor.esAdmin) throw new Error("Solo un administrador puede administrar cuentas.");
  return actor;
}

export const crearCuentaFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => nuevaCuentaSchema.parse(input))
  .handler(async ({ data, context }) => cuentas.crearCuenta(await administrador(context.userId), data));

export const cambiarAccesoFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => cuentaId.extend({ activo: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    await cuentas.cambiarAcceso(await administrador(context.userId), data.userId, data.activo);
    return { ok: true };
  });

export const restablecerPasswordFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => cuentaId.parse(input))
  .handler(async ({ data, context }) => cuentas.restablecerPassword(await administrador(context.userId), data.userId));

export const quitarAdministradorFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => cuentaId.parse(input))
  .handler(async ({ data, context }) => {
    await cuentas.quitarAdministrador(await administrador(context.userId), data.userId);
    return { ok: true };
  });

export const enlazarCupoFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => cuentaId.extend({ cupoId: z.uuid().nullable() }).parse(input))
  .handler(async ({ data, context }) => {
    await administrador(context.userId);
    if (!(await cuentas.enlazarCupo(data.userId, data.cupoId))) {
      throw new Error("No se pudo enlazar: el cupo debe estar ocupado y sin otra cuenta.");
    }
    return { ok: true };
  });

export const definirPasswordInicialFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ password: z.string().min(PASSWORD_MIN_LENGTH).max(72) }).parse(input))
  .handler(async ({ data, context }) => {
    await cuentas.definirPasswordInicial(context.userId, data.password);
    return { ok: true };
  });
