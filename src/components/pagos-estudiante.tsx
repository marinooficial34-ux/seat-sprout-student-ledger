import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, ChevronRight, Loader2, Plus, Receipt } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PAGOS_POR_PAGINA, pagoSchema, type RegistroPago } from "@/lib/estudiantes-schema";
import { listarPagos, registrarPago } from "@/lib/estudiantes.functions";
import { cn } from "@/lib/utils";

function hoy(): string {
  const ahora = new Date();
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;
}

function fechaLegible(fecha: string): string {
  const [anio, mes, dia] = fecha.split("-");
  return `${dia ?? ""}/${mes ?? ""}/${anio ?? ""}`;
}

export function PagosEstudiante({ estudianteId }: { estudianteId: string }) {
  const [pagina, setPagina] = useState(0);
  const [abierto, setAbierto] = useState(false);
  const [pagoId, setPagoId] = useState(() => crypto.randomUUID());
  const queryClient = useQueryClient();
  const listar = useServerFn(listarPagos);
  const registrar = useServerFn(registrarPago);

  const { data, isPending, isError } = useQuery({
    queryKey: ["pagos", estudianteId, pagina],
    queryFn: () => listar({ data: { estudianteId, pagina } }),
    placeholderData: keepPreviousData,
  });

  const mutation = useMutation({
    mutationFn: (pago: RegistroPago) => registrar({ data: pago }),
    onSuccess: async () => {
      setPagoId(crypto.randomUUID());
      setAbierto(false);
      setPagina(0);
      await queryClient.invalidateQueries({ queryKey: ["pagos", estudianteId] });
      toast.success("Pago registrado.");
    },
    onError: (error) => {
      toast.error(error instanceof Error && error.message ? error.message : "No se registró el pago.");
    },
  });

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const datos = new FormData(event.currentTarget);
    const resultado = pagoSchema.safeParse({
      id: pagoId,
      estudiante_id: estudianteId,
      fecha: String(datos.get("fecha") ?? ""),
      concepto: String(datos.get("concepto") ?? ""),
      valor: Number(datos.get("valor")),
      estado: String(datos.get("estado") ?? ""),
    });
    if (!resultado.success) {
      toast.error("Revisa el pago: fecha válida, concepto y un valor mayor que cero.");
      return;
    }
    mutation.mutate(resultado.data);
  }

  const total = data?.total ?? 0;
  const paginas = Math.max(1, Math.ceil(total / PAGOS_POR_PAGINA));

  return (
    <section className="mt-6 border-t pt-5" aria-label="Pagos del estudiante">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h3 className="flex min-w-0 items-center gap-2 font-display text-xl font-semibold">
          <Receipt className="size-4 shrink-0 text-primary" /> <span className="truncate">Historial de pagos</span>
        </h3>
        {!abierto && (
          <Button type="button" size="sm" variant="outline" onClick={() => setAbierto(true)}>
            <Plus /> Registrar pago
          </Button>
        )}
      </div>

      {abierto && (
        <form className="mt-4 space-y-3 rounded-2xl bg-muted p-4" onSubmit={enviar} aria-label="Registrar pago">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pago-fecha">Fecha</Label>
              <Input id="pago-fecha" name="fecha" type="date" required defaultValue={hoy()} className="h-11 bg-background" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pago-valor">Valor</Label>
              <Input id="pago-valor" name="valor" type="number" required min={0.01} step="0.01" inputMode="decimal" className="h-11 bg-background" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pago-concepto">Concepto</Label>
              <Input id="pago-concepto" name="concepto" required maxLength={200} className="h-11 bg-background" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pago-estado">Estado</Label>
              <select
                id="pago-estado"
                name="estado"
                defaultValue="pagado"
                className="flex h-11 w-full rounded-md border bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="pagado">Pagado</option>
                <option value="pendiente">Pendiente</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setAbierto(false)} disabled={mutation.isPending}>Cancelar</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="animate-spin" /> : <Plus />}
              {mutation.isPending ? "Guardando…" : "Guardar pago"}
            </Button>
          </div>
        </form>
      )}

      {isPending ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando pagos…</p>
      ) : isError ? (
        <p className="mt-4 text-sm text-destructive" role="alert">No pudimos cargar el historial de pagos.</p>
      ) : total === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Aún no hay pagos registrados para este estudiante.</p>
      ) : (
        <>
          <ul className="mt-4 space-y-2">
            {data.pagos.map((pago) => (
              <li key={pago.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{pago.concepto}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{fechaLegible(pago.fecha)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">$ {Number(pago.valor).toLocaleString("es-CO")}</p>
                  <span
                    className={cn(
                      "mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      pago.estado === "pagado" ? "bg-available-soft text-available-foreground" : "bg-pending-soft text-pending-foreground",
                    )}
                  >
                    {pago.estado === "pagado" ? "Pagado" : "Pendiente"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {paginas > 1 && (
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <Button type="button" size="sm" variant="ghost" disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}>
                <ChevronLeft /> Anteriores
              </Button>
              <span>Página {pagina + 1} de {paginas}</span>
              <Button type="button" size="sm" variant="ghost" disabled={pagina + 1 >= paginas} onClick={() => setPagina((p) => p + 1)}>
                Siguientes <ChevronRight />
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
