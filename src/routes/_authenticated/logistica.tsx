import { createFileRoute } from "@tanstack/react-router";

import { ActividadesModulo } from "@/components/actividades-modulo";

export const Route = createFileRoute("/_authenticated/logistica")({
  head: () => ({
    meta: [
      { title: "Logística | MARINO ID" },
      { name: "description", content: "Puestos, responsables, recursos y asignaciones de MARINO ID." },
      { property: "og:title", content: "Logística | MARINO ID" },
      { property: "og:description", content: "Puestos, responsables, recursos y asignaciones de MARINO ID." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Pagina,
});

function Pagina() {
  const { esAdmin } = Route.useRouteContext();
  return <ActividadesModulo tipo="logistica" esAdmin={esAdmin} />;
}
