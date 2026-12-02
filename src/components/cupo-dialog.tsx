import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Pencil,
  Phone,
  Plus,
  User,
  Users,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { EditarEstudiante } from "@/components/editar-estudiante";
import { EliminarIntegrante } from "@/components/eliminar-integrante";
import { PagosEstudiante } from "@/components/pagos-estudiante";
import { cuposQueryOptions, registrarEstudiante } from "@/lib/cupos";
import { codigoIntegrante, pagoAlDia, type Cupo } from "@/lib/cupos-model";
import { cn } from "@/lib/utils";

interface CupoDialogProps {
  cupo: Cupo | null;
  onClose: () => void;
}

export function CupoDialog({ cupo, onClose }: CupoDialogProps) {
  return (
    <Dialog open={cupo !== null} onOpenChange={(abierto) => !abierto && onClose()}>
      {cupo && (
        <DialogContent className="max-h-[92dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-3xl p-5 sm:max-w-xl sm:p-7">
          {cupo.estado_cupo === "ocupado" ? (
            <FichaEstudiante cupo={cupo} onClose={onClose} />
          ) : cupo.estado_cupo === "disponible" && cupo.numero_cupo !== null ? (
            <FormularioRegistro cupo={cupo} onClose={onClose} />
          ) : (
            <div className="py-4 text-center">
              <Clock className="mx-auto size-9 text-pending-foreground" />
              <DialogHeader className="mt-4 text-center">
                <DialogTitle className="font-display text-3xl">Cupo {cupo.numero_cupo}</DialogTitle>
                <DialogDescription>
                  Este cupo tiene una reserva en curso. Actualiza el panel en unos momentos para
                  consultar su estado.
                </DialogDescription>
              </DialogHeader>
              <Button className="mt-6" variant="outline" onClick={onClose}>
                Cerrar
              </Button>
            </div>
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}

function FotoEstudiante({ path, nombre }: { path: string | null; nombre: string }) {
  const { data: url } = useQuery({
    queryKey: ["foto-estudiante", path],
    enabled: Boolean(path),
    staleTime: 45 * 60 * 1000,
    queryFn: async () => {
      if (!path) return null;
      const { data, error } = await supabase.storage
        .from("fotos-estudiantes")
        .createSignedUrl(path, 60 * 60);
      if (error) return null;
      return data.signedUrl;
    },
  });

  return (
    <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-secondary text-secondary-foreground">
      {url ? (
        <img src={url} alt={`Foto de ${nombre}`} className="size-full object-cover" />
      ) : (
        <User className="size-8" />
      )}
    </div>
  );
}

function FichaEstudiante({ cupo: inicial, onClose }: { cupo: Cupo; onClose: () => void }) {
  const [editando, setEditando] = useState(false);
  const { data: actual } = useQuery({
    ...cuposQueryOptions,
    select: (lista) => lista.find((item) => item.id === inicial.id),
  });
  const cupo = actual ?? inicial;
  const nombre = cupo.nombre || "Estudiante registrado";
  const alDia = pagoAlDia(cupo.estado_pago);
  const detalles = [
    { icon: FileText, etiqueta: "Documento", valor: cupo.documento },
    { icon: Phone, etiqueta: "Teléfono", valor: cupo.telefono },
    { icon: Calendar, etiqueta: "Edad", valor: cupo.edad === null ? null : `${cupo.edad} años` },
    { icon: Users, etiqueta: "Grupo", valor: cupo.grupo },
    { icon: Briefcase, etiqueta: "Cargo", valor: cupo.cargo },
  ];

  return (
    <div>
      <DialogHeader className="pr-8 text-left">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Cupo {cupo.numero_cupo} · Código {codigoIntegrante(cupo.numero_cupo)}
        </p>
        <DialogTitle className="font-display text-3xl">Ficha del estudiante</DialogTitle>
        <DialogDescription>Información registrada en este cupo.</DialogDescription>
      </DialogHeader>

      <div className="mt-6 flex items-center gap-4 rounded-2xl bg-muted p-4">
        <FotoEstudiante path={cupo.foto_url} nombre={nombre} />
        <div className="min-w-0">
          <h3 className="truncate font-display text-2xl font-semibold">{nombre}</h3>
          <span
            className={cn(
              "mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
              alDia
                ? "bg-available-soft text-available-foreground"
                : "bg-pending-soft text-pending-foreground",
            )}
          >
            {alDia ? <CheckCircle2 className="size-3.5" /> : <Clock className="size-3.5" />}
            {alDia ? "Pago al día" : cupo.estado_pago || "Pago pendiente"}
          </span>
        </div>
      </div>

      {editando ? (
        <EditarEstudiante cupo={cupo} onDone={() => setEditando(false)} />
      ) : (
        <>
          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            {detalles.map(({ icon: Icon, etiqueta, valor }) => (
              <div key={etiqueta} className="rounded-xl border p-3.5">
                <dt className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Icon className="size-3.5" /> {etiqueta}
                </dt>
                <dd className="mt-1.5 break-words text-sm font-semibold">
                  {valor || "No registrado"}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Button className="w-full uppercase tracking-wide sm:w-auto" onClick={() => setEditando(true)}>
              <Pencil /> Editar información
            </Button>
            <EliminarIntegrante cupo={cupo} onDeleted={onClose} />
          </div>

          <PagosEstudiante estudianteId={cupo.id} />
        </>
      )}
    </div>
  );
}

function FormularioRegistro({ cupo: inicial, onClose }: { cupo: Cupo; onClose: () => void }) {
  const [foto, setFoto] = useState<File | null>(null);
  const [cupoId, setCupoId] = useState(inicial.id);
  const queryClient = useQueryClient();
  const { data: libres = [] } = useQuery({
    ...cuposQueryOptions,
    select: (lista) =>
      lista.filter((item) => item.estado_cupo === "disponible" && item.numero_cupo !== null),
  });
  const cupo = libres.find((item) => item.id === cupoId) ?? inicial;
  const mutation = useMutation({
    mutationFn: registrarEstudiante,
    onSuccess: async (resultado) => {
      await queryClient.invalidateQueries({ queryKey: ["cupos"] });
      if (resultado.completo) {
        toast.success(`Estudiante registrado en el cupo ${cupo.numero_cupo}.`);
      } else {
        toast.warning(resultado.advertencia || "El registro quedó incompleto.");
      }
      onClose();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "No pudimos registrar al estudiante.");
    },
  });

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const datos = new FormData(event.currentTarget);
    const texto = (campo: string) => String(datos.get(campo) ?? "").trim();
    const edad = Number(texto("edad"));

    if (!Number.isInteger(edad) || edad < 1 || edad > 120) {
      toast.error("Ingresa una edad válida entre 1 y 120 años.");
      return;
    }
    if (foto && foto.size > 5 * 1024 * 1024) {
      toast.error("La foto no puede superar 5 MB.");
      return;
    }
    if (foto && !["image/jpeg", "image/png", "image/webp"].includes(foto.type)) {
      toast.error("La foto debe ser JPG, PNG o WebP.");
      return;
    }

    mutation.mutate({
      cupoId: cupo.id,
      numeroCupo: cupo.numero_cupo!,
      nombre: texto("nombre"),
      edad,
      documento: texto("documento"),
      grupo: texto("grupo") || null,
      cargo: texto("cargo") || null,
      telefono: texto("telefono"),
      estadoPago: texto("estado_pago"),
      foto,
    });
  }

  return (
    <div>
      <DialogHeader className="pr-8 text-left">
        <div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-available-soft text-available-foreground">
          <Plus className="size-5" />
        </div>
        <DialogTitle className="font-display text-3xl">
          Registrar integrante {codigoIntegrante(cupo.numero_cupo)}
        </DialogTitle>
        <DialogDescription>
          Completa los datos del integrante. El cupo {cupo.numero_cupo} pasará a estar ocupado.
        </DialogDescription>
      </DialogHeader>

      <form className="mt-6 space-y-4" onSubmit={enviar}>
        <div className="space-y-2">
          <Label htmlFor="codigo">Código de integrante</Label>
          <select
            id="codigo"
            value={cupo.id}
            onChange={(event) => setCupoId(event.target.value)}
            disabled={mutation.isPending}
            className="flex h-11 w-full rounded-md border bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            {(libres.length > 0 ? libres : [cupo]).map((item) => (
              <option key={item.id} value={item.id}>
                {codigoIntegrante(item.numero_cupo)} · Cupo {item.numero_cupo}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">El código corresponde al cupo que ocupará.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="nombre">Nombre completo</Label>
          <Input
            id="nombre"
            name="nombre"
            required
            minLength={3}
            maxLength={120}
            autoComplete="name"
            className="h-11"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="documento">Documento</Label>
            <Input
              id="documento"
              name="documento"
              required
              minLength={3}
              maxLength={40}
              className="h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edad">Edad</Label>
            <Input
              id="edad"
              name="edad"
              type="number"
              required
              min={1}
              max={120}
              className="h-11"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="telefono">Teléfono</Label>
            <Input
              id="telefono"
              name="telefono"
              type="tel"
              required
              minLength={6}
              maxLength={30}
              autoComplete="tel"
              className="h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="estado_pago">Estado de pago</Label>
            <select
              id="estado_pago"
              name="estado_pago"
              className="flex h-11 w-full rounded-md border bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="Pendiente">Pendiente</option>
              <option value="Al día">Al día</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="grupo">
              Grupo <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Input id="grupo" name="grupo" maxLength={60} className="h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cargo">
              Cargo <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Input id="cargo" name="cargo" maxLength={80} className="h-11" />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="foto">
            Fotografía <span className="font-normal text-muted-foreground">(opcional)</span>
          </Label>
          <div className="flex items-center gap-3 rounded-xl border border-dashed p-3">
            <Camera className="size-5 shrink-0 text-muted-foreground" />
            <Input
              id="foto"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setFoto(event.target.files?.[0] ?? null)}
              className="h-auto border-0 px-0 py-1 shadow-none file:mr-3 file:rounded-md file:bg-secondary file:px-3 file:py-2 file:text-xs file:font-semibold file:text-secondary-foreground"
            />
          </div>
          <p className="text-xs text-muted-foreground">JPG, PNG o WebP. Máximo 5 MB.</p>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Cancelar
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="animate-spin" /> : <Plus />}
            {mutation.isPending ? "Registrando…" : "Registrar estudiante"}
          </Button>
        </div>
      </form>
    </div>
  );
}
