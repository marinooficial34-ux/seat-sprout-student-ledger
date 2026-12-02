import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { codigoIntegrante, type Cupo } from "@/lib/cupos-model";
import { eliminarIntegrante } from "@/lib/estudiantes.functions";

export function EliminarIntegrante({ cupo, onDeleted }: { cupo: Cupo; onDeleted: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const queryClient = useQueryClient();
  const eliminar = useServerFn(eliminarIntegrante);
  const nombre = cupo.nombre || "este integrante";

  const mutation = useMutation({
    mutationFn: () => eliminar({ data: { cupoId: cupo.id } }),
    onSuccess: async ({ fotoAnterior }) => {
      if (fotoAnterior) await supabase.storage.from("fotos-estudiantes").remove([fotoAnterior]);
      queryClient.removeQueries({ queryKey: ["pagos", cupo.id] });
      await queryClient.invalidateQueries({ queryKey: ["cupos"] });
      toast.success(`Integrante eliminado. El cupo ${cupo.numero_cupo} quedó disponible.`);
      setAbierto(false);
      onDeleted();
    },
    onError: (error) => {
      toast.error(error instanceof Error && error.message ? error.message : "No se eliminó el integrante.");
    },
  });

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="w-full border-destructive/40 text-destructive uppercase tracking-wide hover:bg-destructive/10 hover:text-destructive sm:w-auto"
        onClick={() => setAbierto(true)}
      >
        <Trash2 /> Eliminar integrante
      </Button>

      <AlertDialog open={abierto} onOpenChange={(valor) => !mutation.isPending && setAbierto(valor)}>
        <AlertDialogContent className="w-[calc(100%-2rem)] rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl">¿Eliminar a {nombre}?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borrarán definitivamente sus datos, su fotografía y su historial de pagos. El cupo{" "}
              {cupo.numero_cupo} ({codigoIntegrante(cupo.numero_cupo)}) quedará disponible. Esta acción no se
              puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={mutation.isPending}>Cancelar</AlertDialogCancel>
            <Button variant="destructive" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
              {mutation.isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}
              {mutation.isPending ? "Eliminando…" : "Sí, eliminar"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
