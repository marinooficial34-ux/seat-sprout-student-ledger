import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  generarPasswordTemporal,
  motivoNoCrear,
  motivoNoGestionar,
  type Actor,
  type NuevaCuenta,
  type Objetivo,
} from "@/lib/cuentas-reglas";

async function rolesDe(userId: string): Promise<Objetivo> {
  const { data, error } = await supabaseAdmin.from("roles_usuario").select("role,principal").eq("user_id", userId);
  if (error) throw new Error("No pudimos verificar los permisos de la cuenta.");
  const esAdmin = data.some((rol) => rol.role === "admin");
  return { id: userId, esAdmin, esPrincipal: data.some((rol) => rol.role === "admin" && rol.principal) };
}

/** Permisos del que llama, leídos de la base de datos: nunca se confía en lo que envía el navegador. */
export async function actorDe(userId: string): Promise<Actor> {
  const [roles, perfil] = await Promise.all([
    rolesDe(userId),
    supabaseAdmin.from("perfiles").select("activo,debe_cambiar_password").eq("id", userId).maybeSingle(),
  ]);
  const habilitado = Boolean(perfil.data?.activo) && !perfil.data?.debe_cambiar_password;
  return { id: userId, esAdmin: habilitado && roles.esAdmin, esPrincipal: habilitado && roles.esPrincipal };
}

async function objetivoGestionable(actor: Actor, userId: string): Promise<Objetivo> {
  const objetivo = await rolesDe(userId);
  const motivo = motivoNoGestionar(actor, objetivo);
  if (motivo) throw new Error(motivo);
  return objetivo;
}

export async function crearCuenta(actor: Actor, input: NuevaCuenta) {
  const { count, error: conteoError } = await supabaseAdmin
    .from("roles_usuario").select("id", { count: "exact", head: true }).eq("role", "admin");
  if (conteoError || count === null) throw new Error("No pudimos verificar los administradores actuales.");
  const motivo = motivoNoCrear(actor, input.tipo, count);
  if (motivo) throw new Error(motivo);

  const passwordTemporal = generarPasswordTemporal();
  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: input.email,
    password: passwordTemporal,
    email_confirm: true,
    user_metadata: { nombre: input.nombre },
  });
  if (error || !data.user) {
    if (error?.message.toLowerCase().includes("already")) throw new Error("Ya existe una cuenta con ese correo.");
    throw new Error("No se pudo crear la cuenta. Revisa el correo e inténtalo de nuevo.");
  }
  const id = data.user.id;

  try {
    const { error: perfilError } = await supabaseAdmin.from("perfiles")
      .update({ nombre: input.nombre, activo: true, debe_cambiar_password: true }).eq("id", id);
    if (perfilError) throw new Error("perfil");
    if (input.tipo === "admin") {
      const { error: rolError } = await supabaseAdmin.from("roles_usuario").update({ role: "admin" }).eq("user_id", id);
      if (rolError) throw new Error("rol");
    }
  } catch {
    // La cuenta quedó a medias: se retira para no dejar un acceso sin configurar.
    await supabaseAdmin.auth.admin.deleteUser(id);
    throw new Error("No se pudo terminar de configurar la cuenta. No se creó nada.");
  }

  let cupoEnlazado = true;
  if (input.cupoId) cupoEnlazado = await enlazarCupo(id, input.cupoId);
  return { id, passwordTemporal, cupoEnlazado };
}

export async function enlazarCupo(userId: string, cupoId: string | null): Promise<boolean> {
  const { error: limpiarError } = await supabaseAdmin.from("estudiantes").update({ user_id: null }).eq("user_id", userId);
  if (limpiarError) return false;
  if (!cupoId) return true;
  const { data, error } = await supabaseAdmin.from("estudiantes").update({ user_id: userId })
    .eq("id", cupoId).eq("estado_cupo", "ocupado").is("user_id", null).select("id").maybeSingle();
  return !error && Boolean(data);
}

export async function cambiarAcceso(actor: Actor, userId: string, activo: boolean) {
  await objetivoGestionable(actor, userId);
  const { error } = await supabaseAdmin.from("perfiles").update({ activo }).eq("id", userId);
  if (error) throw new Error("No se pudo cambiar el acceso de la cuenta.");
  // Además de los permisos, se bloquea el inicio de sesión mientras la cuenta esté suspendida.
  await supabaseAdmin.auth.admin.updateUserById(userId, { ban_duration: activo ? "none" : "876000h" });
}

export async function restablecerPassword(actor: Actor, userId: string) {
  await objetivoGestionable(actor, userId);
  const passwordTemporal = generarPasswordTemporal();
  const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password: passwordTemporal });
  if (error) throw new Error("No se pudo generar la contraseña temporal.");
  const { error: perfilError } = await supabaseAdmin.from("perfiles").update({ debe_cambiar_password: true }).eq("id", userId);
  if (perfilError) throw new Error("La contraseña cambió, pero no se pudo exigir el cambio en el próximo ingreso.");
  return { passwordTemporal };
}

export async function quitarAdministrador(actor: Actor, userId: string) {
  if (!actor.esPrincipal) throw new Error("Solo el administrador principal puede quitar a otro administrador.");
  const objetivo = await objetivoGestionable(actor, userId);
  if (!objetivo.esAdmin) throw new Error("Esa cuenta no es administradora.");
  const { error } = await supabaseAdmin.from("roles_usuario").update({ role: "usuario" }).eq("user_id", userId).eq("principal", false);
  if (error) throw new Error("No se pudieron quitar los permisos.");
  await cambiarAcceso(actor, userId, false);
}

export async function definirPasswordInicial(userId: string, password: string) {
  const { data: perfil, error } = await supabaseAdmin.from("perfiles").select("debe_cambiar_password").eq("id", userId).maybeSingle();
  if (error || !perfil?.debe_cambiar_password) throw new Error("Tu cuenta no tiene un cambio de contraseña pendiente.");
  const { error: passwordError } = await supabaseAdmin.auth.admin.updateUserById(userId, { password });
  if (passwordError) throw new Error("Esa contraseña no es válida. Usa una distinta y más larga.");
  const { error: perfilError } = await supabaseAdmin.from("perfiles").update({ debe_cambiar_password: false }).eq("id", userId);
  if (perfilError) throw new Error("No se pudo completar el cambio. Inténtalo de nuevo.");
}
