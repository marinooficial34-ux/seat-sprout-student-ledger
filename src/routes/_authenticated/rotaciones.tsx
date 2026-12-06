import { createFileRoute } from "@tanstack/react-router";

import { ActividadesModulo } from "@/components/actividades-modulo";

export const Route = createFileRoute("/_authenticated/rotaciones")({
  head: () => ({
    meta: [
      { title: "Rotaciones | MARINO ID" },
      { name: "description", content: "Rotaciones hospitalarias y estudiantes asignados." },
      { property: "og:title", content: "Rotaciones | MARINO ID" },
      { property: "og:description", content: "Rotaciones hospitalarias y estudiantes asignados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Pagina,
});

function Pagina() {
  const { esAdmin } = Route.useRouteContext();
  return <ActividadesModulo tipo="rotacion" esAdmin={esAdmin} />;
}
