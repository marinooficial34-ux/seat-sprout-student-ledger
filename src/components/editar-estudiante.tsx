import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Loader2, Save } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { subirFoto } from "@/lib/cupos";
import { pagoAlDia, type Cupo } from "@/lib/cupos-model";
import { estudianteSchema, type EdicionEstudiante } from "@/lib/estudiantes-schema";
import { actualizarEstudiante } from "@/lib/estudiantes.functions";

const FOTOS_PERMITIDAS = ["image/jpeg", "image/png", "image/webp"];

export function EditarEstudiante({ cupo, onDone }: { cupo: Cupo; onDone: () => void }) {
  const [foto, setFoto] = useState<File | null>(null);
  const queryClient = useQueryClient();
  const guardar = useServerFn(actualizarEstudiante);

  const mutation = useMutation({
    mutationFn: async (campos: EdicionEstudiante) => {
      let nuevaFoto: string | null = null;
      if (foto && cupo.numero_cupo !== null) nuevaFoto = await subirFoto(foto, cupo.numero_cupo);
      try {
        return await guardar({ data: nuevaFoto ? { ...campos, foto_url: nuevaFoto } : campos });
      } catch (error) {
        if (nuevaFoto) await supabase.storage.from("fotos-estudiantes").remove([nuevaFoto]);
        throw error;
      }
    },
    onSuccess: async (actualizado) => {
      queryClient.setQueryData<Cupo[]>(["cupos"], (previos) =>
        previos?.map((item) => (item.id === actualizado.id ? actualizado : item)),
      );
      await queryClient.invalidateQueries({ queryKey: ["cupos"] });
      toast.success("Los cambios se guardaron correctamente.");
      onDone();
    },
    onError: (error) => {
      toast.error(error instanceof Error && error.message ? error.message : "No se guardaron los cambios.");
    },
  });

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const datos = new FormData(event.currentTarget);
    const texto = (campo: string) => String(datos.get(campo) ?? "").trim();
    const edadTexto = texto("edad");

    if (foto && foto.size > 5 * 1024 * 1024) {
      toast.error("La foto no puede superar 5 MB.");
      return;
    }
    if (foto && !FOTOS_PERMITIDAS.includes(foto.type)) {
      toast.error("La foto debe ser JPG, PNG o WebP.");
      return;
    }

    const resultado = estudianteSchema.safeParse({
      cupoId: cupo.id,
      nombre: texto("nombre"),
      documento: texto("documento") || null,
      edad: edadTexto === "" ? null : Number(edadTexto),
      telefono: texto("telefono") || null,
      grupo: texto("grupo") || null,
      cargo: texto("cargo") || null,
      estado_pago: texto("estado_pago"),
    });
    if (!resultado.success) {
      toast.error("Revisa los datos: el nombre es obligatorio y la edad debe estar entre 1 y 120 años.");
      return;
    }
    mutation.mutate(resultado.data);
  }

  return (
    <form className="mt-5 space-y-4" onSubmit={enviar} aria-label="Editar información del estudiante">
      <div className="space-y-2">
        <Label htmlFor="editar-nombre">Nombre completo</Label>
        <Input id="editar-nombre" name="nombre" required maxLength={120} defaultValue={cupo.nombre ?? ""} className="h-11" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="editar-documento">Documento</Label>
          <Input id="editar-documento" name="documento" maxLength={40} defaultValue={cupo.documento ?? ""} className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="editar-edad">Edad</Label>
          <Input id="editar-edad" name="edad" type="number" min={1} max={120} defaultValue={cupo.edad ?? ""} className="h-11" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="editar-telefono">Teléfono</Label>
          <Input id="editar-telefono" name="telefono" type="tel" maxLength={30} defaultValue={cupo.telefono ?? ""} className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="editar-estado-pago">Estado de pago</Label>
          <select
            id="editar-estado-pago"
            name="estado_pago"
            defaultValue={pagoAlDia(cupo.estado_pago) ? "Pagado" : "Pendiente"}
            className="flex h-11 w-full rounded-md border bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="Pendiente">Pendiente</option>
            <option value="Pagado">Pagado</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="editar-grupo">Grupo</Label>
          <Input id="editar-grupo" name="grupo" maxLength={60} defaultValue={cupo.grupo ?? ""} className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="editar-cargo">Cargo</Label>
          <Input id="editar-cargo" name="cargo" maxLength={80} defaultValue={cupo.cargo ?? ""} className="h-11" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="editar-foto">Fotografía</Label>
        <div className="flex items-center gap-3 rounded-xl border border-dashed p-3">
          <Camera className="size-5 shrink-0 text-muted-foreground" />
          <Input
            id="editar-foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => setFoto(event.target.files?.[0] ?? null)}
            className="h-auto border-0 px-0 py-1 shadow-none file:mr-3 file:rounded-md file:bg-secondary file:px-3 file:py-2 file:text-xs file:font-semibold file:text-secondary-foreground"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {cupo.foto_url ? "Si no eliges una foto nueva, se conserva la actual." : "JPG, PNG o WebP. Máximo 5 MB."}
        </p>
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone} disabled={mutation.isPending}>Cancelar</Button>
        <Button type="submit" disabled={mutation.isPending} className="uppercase tracking-wide">
          {mutation.isPending ? <Loader2 className="animate-spin" /> : <Save />}
          {mutation.isPending ? "Guardando…" : "Guardar cambios"}
        </Button>
      </div>
    </form>
  );
}
