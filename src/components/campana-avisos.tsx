import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useRouteContext } from "@tanstack/react-router";
import { Bell, Check } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { avisosQuery, avisosSinLeer, formatoMomento, marcarLeidos } from "@/lib/modulos";

export function CampanaAvisos() {
  const { userId } = useRouteContext({ from: "/_authenticated" });
  const queryClient = useQueryClient();
  const avisos = useQuery(avisosQuery);
  const [abierto, setAbierto] = useState(false);
  const nuevos = avisosSinLeer(avisos.data ?? [], userId);
  const leer = useMutation({
    mutationFn: (ids: string[]) => marcarLeidos(ids),
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["avisos"] }),
  });

  useEffect(() => {
    const canal = supabase.channel(`avisos-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notificaciones" }, () => {
        void queryClient.invalidateQueries({ queryKey: ["avisos"] });
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(canal);
    };
  }, [queryClient]);

  return (
    <Popover open={abierto} onOpenChange={setAbierto}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={nuevos.length > 0 ? `Avisos: ${nuevos.length} sin leer` : "Avisos"}>
          <Bell />
          {nuevos.length > 0 && <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 py-0.5 text-[10px] font-bold leading-none text-primary-foreground">{nuevos.length > 99 ? "99+" : nuevos.length}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-2rem))] rounded-2xl p-0 shadow-soft">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <div><p className="font-display text-lg font-semibold">Avisos</p><p className="text-xs text-muted-foreground">{nuevos.length} sin leer</p></div>
          {nuevos.length > 0 && <Button variant="ghost" size="sm" disabled={leer.isPending} onClick={() => leer.mutate(nuevos.map((aviso) => aviso.id))}><Check /> Marcar todos</Button>}
        </div>
        {avisos.isPending ? (
          <p className="p-5 text-sm text-muted-foreground">Cargando avisos…</p>
        ) : avisos.isError ? (
          <div className="p-4"><p className="text-sm text-muted-foreground">No se pudieron cargar.</p><Button className="mt-2" variant="outline" size="sm" onClick={() => void avisos.refetch()}>Reintentar</Button></div>
        ) : nuevos.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">No tienes avisos nuevos.</p>
        ) : (
          <ul className="max-h-80 divide-y overflow-y-auto">
            {nuevos.slice(0, 5).map((aviso) => (
              <li key={aviso.id} className="px-4 py-3">
                <p className="text-sm font-semibold">{aviso.titulo}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{aviso.mensaje}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{formatoMomento(aviso.created_at)}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="border-t p-2"><Link to="/avisos" onClick={() => setAbierto(false)} className="flex h-10 items-center justify-center rounded-lg text-sm font-semibold text-primary hover:bg-accent">Ver todos los avisos</Link></div>
      </PopoverContent>
    </Popover>
  );
}
