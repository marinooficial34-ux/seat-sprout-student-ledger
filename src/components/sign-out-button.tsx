import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, LogOut } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export function SignOutButton({ className }: { className?: string }) {
  const [saliendo, setSaliendo] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function cerrarSesion() {
    setSaliendo(true);
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();

    if (error) {
      setSaliendo(false);
      toast.error("No pudimos cerrar la sesión. Inténtalo de nuevo.");
      return;
    }

    await navigate({ to: "/auth", replace: true });
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={cn("gap-2", className)}
      onClick={() => void cerrarSesion()}
      disabled={saliendo}
      aria-label="Cerrar sesión"
    >
      {saliendo ? <Loader2 className="animate-spin" /> : <LogOut />}
      <span className="hidden sm:inline">Cerrar sesión</span>
    </Button>
  );
}
