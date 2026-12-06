import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { Clock, HeartPulse } from "lucide-react";

import { PasswordInicial } from "@/components/password-inicial";
import { SignOutButton } from "@/components/sign-out-button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth", replace: true });

    const { data: perfil, error: errorPerfil } = await supabase
      .from("perfiles")
      .select("activo,debe_cambiar_password")
      .eq("id", data.user.id)
      .maybeSingle();

    if (errorPerfil) throw new Error("No pudimos verificar la autorización de tu cuenta.");

    // Solo decide qué botones se muestran: los permisos reales los aplica la base de datos.
    const { data: roles } = await supabase.from("roles_usuario").select("role").eq("user_id", data.user.id);

    return {
      userEmail: data.user.email ?? perfil?.activo ? data.user.email ?? "" : "",
      userId: data.user.id,
      cuentaActiva: perfil?.activo ?? false,
      debeCambiarPassword: perfil?.debe_cambiar_password ?? false,
      esAdmin: (roles ?? []).some((rol) => rol.role === "admin"),
    };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { cuentaActiva, userEmail, debeCambiarPassword } = Route.useRouteContext();
  // Con contraseña temporal no se abre ningún módulo: la base de datos tampoco entrega datos hasta cambiarla.
  if (cuentaActiva && debeCambiarPassword) return <PasswordInicial email={userEmail} />;
  if (cuentaActiva) return <Outlet />;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-10">
      <section className="w-full max-w-md rounded-3xl border bg-card p-7 text-center shadow-soft sm:p-9">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-pending-soft text-pending-foreground">
          <Clock className="size-6" />
        </div>
        <div className="mt-6 flex items-center justify-center gap-2 text-primary">
          <HeartPulse className="size-5" />
          <span className="font-display text-2xl font-semibold">MARINO ID</span>
        </div>
        <h1 className="mt-5 font-display text-3xl font-semibold">Acceso pendiente</h1>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          Tu cuenta todavía no está activada. El administrador debe autorizarla para que puedas ver los cupos.
        </p>
        {userEmail && <p className="mt-4 truncate text-sm font-medium text-foreground">{userEmail}</p>}
        <SignOutButton className="mt-6 w-full border" />
      </section>
    </main>
  );
}
