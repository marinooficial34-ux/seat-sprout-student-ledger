import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, Loader2, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppHeader } from "@/components/app-header";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  avisosQuery, avisosSinLeer, cuentasQuery, eliminarAviso, formatoMomento, marcarLeidos, nombreCuenta, publicarAviso, type Aviso,
} from "@/lib/modulos";
import { cn } from "@/lib/utils";

const SELECT = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring";
interface Formulario { titulo: string; mensaje: string; destino: string }
const NUEVO: Formulario = { titulo: "", mensaje: "", destino: "" };

export function AvisosModulo({ esAdmin, userId }: { esAdmin: boolean; userId: string }) {
  const queryClient = useQueryClient();
  const avisos = useQuery(avisosQuery);
  const cuentas = useQuery({ ...cuentasQuery, enabled: esAdmin });
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [porEliminar, setPorEliminar] = useState<Aviso | null>(null);
  const [filtro, setFiltro] = useState<"todos" | "nuevos">("todos");
  const refrescar = () => queryClient.invalidateQueries({ queryKey: ["avisos"] });
  const cuentasLista = cuentas.data?.cuentas ?? [];
  const estudiantes = cuentasLista.filter((cuenta) => !cuenta.esAdmin);
  const nombres = new Map(cuentasLista.map((cuenta) => [cuenta.id, nombreCuenta(cuenta)]));

  const publicar = useMutation({
    mutationFn: (datos: Formulario) => publicarAviso(datos.titulo.trim(), datos.mensaje.trim(), datos.destino || null),
    onSuccess: () => {
      toast.success("Aviso publicado.");
      setFormulario(null);
    },
    onError: (error) => toast.error(error.message),
    onSettled: refrescar,
  });
  const leer = useMutation({
    mutationFn: (ids: string[]) => marcarLeidos(ids),
    onSuccess: () => toast.success("Lectura actualizada."),
    onError: (error) => toast.error(error.message),
    onSettled: refrescar,
  });
  const eliminar = useMutation({
    mutationFn: (id: string) => eliminarAviso(id),
    onSuccess: () => toast.success("Aviso eliminado."),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setPorEliminar(null);
      return refrescar();
    },
  });

  function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (formulario) publicar.mutate(formulario);
  }
  const todos = avisos.data ?? [];
  const nuevos = avisosSinLeer(todos, userId);
  const idsNuevos = new Set(nuevos.map((aviso) => aviso.id));
  const lista = todos.filter((aviso) => filtro === "todos" || idsNuevos.has(aviso.id));

  return (
    <div className="min-h-dvh bg-background">
      <AppHeader />
      <main className="mx-auto max-w-4xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Avisos</p>
        <div className="mt-2 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div>
            <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Comunicaciones institucionales</h1>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              {esAdmin ? "Publica avisos generales o personales y consulta los anteriores." : "Consulta los avisos generales y las comunicaciones dirigidas a ti."}
            </p>
          </div>
          {esAdmin && <Button className="rounded-xl" onClick={() => setFormulario(NUEVO)}><Plus /> Publicar aviso</Button>}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-xl bg-muted p-1">
            <Button variant={filtro === "todos" ? "default" : "ghost"} size="sm" onClick={() => setFiltro("todos")}>Todos</Button>
            <Button variant={filtro === "nuevos" ? "default" : "ghost"} size="sm" onClick={() => setFiltro("nuevos")}>Nuevos ({nuevos.length})</Button>
          </div>
          {nuevos.length > 0 && <Button variant="outline" size="sm" disabled={leer.isPending} onClick={() => leer.mutate(nuevos.map((aviso) => aviso.id))}><Check /> Marcar todos como leídos</Button>}
        </div>

        {avisos.isPending ? (
          <p className="mt-10 flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>
        ) : avisos.isError ? (
          <div className="mt-10 text-center" role="alert"><p className="text-muted-foreground">No pudimos cargar los avisos.</p><Button className="mt-4" onClick={() => void avisos.refetch()}>Intentar de nuevo</Button></div>
        ) : lista.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed p-8 text-center text-muted-foreground">{filtro === "nuevos" ? "No tienes avisos nuevos." : "Todavía no hay avisos."}</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {lista.map((aviso) => {
              const nuevo = idsNuevos.has(aviso.id);
              return (
                <li key={aviso.id} className={cn("rounded-2xl border bg-card p-4 shadow-soft sm:p-5", nuevo && "border-primary/40")}>
                  <div className="flex items-start gap-3">
                    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", nuevo ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}><Bell className="size-4" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl font-semibold leading-tight">{aviso.titulo}</h2>
                        <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", nuevo ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>{nuevo ? "Nuevo" : "Leído"}</span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{aviso.mensaje}</p>
                      <p className="mt-3 text-xs text-muted-foreground">
                        {formatoMomento(aviso.created_at)} · {aviso.user_id ? `Para ${esAdmin ? nombres.get(aviso.user_id) ?? "un estudiante" : "ti"}` : "Aviso general"}
                        {aviso.created_by === userId ? " · Publicado por ti" : ""}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {nuevo && <Button variant="outline" size="sm" disabled={leer.isPending} onClick={() => leer.mutate([aviso.id])}><Check /> Marcar como leído</Button>}
                        {esAdmin && <Button variant="outline" size="sm" className="text-destructive" onClick={() => setPorEliminar(aviso)}><Trash2 /> Eliminar</Button>}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <Dialog open={formulario !== null} onOpenChange={(abierto) => !abierto && setFormulario(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Publicar aviso</DialogTitle><DialogDescription>Puede ser general para todos o personal para un estudiante.</DialogDescription></DialogHeader>
          {formulario && (
            <form onSubmit={enviar} className="grid gap-4">
              <div className="grid gap-2"><Label htmlFor="aviso-titulo">Título</Label><Input id="aviso-titulo" required minLength={3} maxLength={160} value={formulario.titulo} onChange={(event) => setFormulario({ ...formulario, titulo: event.target.value })} /></div>
              <div className="grid gap-2"><Label htmlFor="aviso-mensaje">Mensaje</Label><Textarea id="aviso-mensaje" required minLength={3} maxLength={1500} rows={5} value={formulario.mensaje} onChange={(event) => setFormulario({ ...formulario, mensaje: event.target.value })} /></div>
              <div className="grid gap-2">
                <Label htmlFor="aviso-destino">Destinatario</Label>
                <select id="aviso-destino" className={SELECT} value={formulario.destino} onChange={(event) => setFormulario({ ...formulario, destino: event.target.value })}>
                  <option value="">Todos los estudiantes</option>
                  {estudiantes.map((cuenta) => <option key={cuenta.id} value={cuenta.id}>{nombreCuenta(cuenta)}</option>)}
                </select>
                {cuentas.isPending && <p className="text-xs text-muted-foreground">Cargando estudiantes…</p>}
              </div>
              <div className="grid grid-cols-2 gap-3"><Button type="button" variant="outline" onClick={() => setFormulario(null)}>Cancelar</Button><Button type="submit" disabled={publicar.isPending}>{publicar.isPending && <Loader2 className="animate-spin" />} Publicar</Button></div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={porEliminar !== null} onOpenChange={(abierto) => !abierto && setPorEliminar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>¿Eliminar «{porEliminar?.titulo}»?</AlertDialogTitle><AlertDialogDescription>Se eliminará este aviso y sus marcas de lectura. No afecta a estudiantes, eventos ni solicitudes.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => porEliminar && eliminar.mutate(porEliminar.id)}>Eliminar</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
