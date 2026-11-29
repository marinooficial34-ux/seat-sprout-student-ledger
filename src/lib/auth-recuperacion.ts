import { supabase } from "@/integrations/supabase/client";

/**
 * Envía a Supabase la solicitud de un enlace de recuperación.
 * El enlace apunta a /restablecer, que debe estar permitido en
 * Authentication → URL Configuration → Redirect URLs del proyecto.
 */
export async function solicitarEnlaceRecuperacion(email: string): Promise<void> {
  const redirectTo = `${window.location.origin}/restablecer`;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo,
  });

  if (error) {
    const normalizado = error.message.toLowerCase();
    if (normalizado.includes("rate limit")) {
      throw new Error("Solicitaste muchos enlaces. Espera unos minutos e inténtalo de nuevo.");
    }
    throw new Error("No pudimos enviar el correo. Revisa la dirección e inténtalo de nuevo.");
  }
}

/**
 * Indica si el navegador ya tiene una sesión de recuperación abierta
 * (el enlace del correo fue válido y todavía no venció).
 */
export async function haySesionActiva(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  return Boolean(data.session);
}

/** Guarda la contraseña nueva en la cuenta con sesión de recuperación. */
export async function definirNuevaPassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const normalizado = error.message.toLowerCase();
    if (normalizado.includes("sensitive") || normalizado.includes("password")) {
      throw new Error("Esa contraseña no es válida. Usa una distinta y más larga.");
    }
    throw new Error("No pudimos guardar la contraseña nueva. Inténtalo de nuevo.");
  }
}
