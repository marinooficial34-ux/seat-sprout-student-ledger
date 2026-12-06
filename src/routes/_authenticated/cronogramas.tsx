import { createFileRoute } from "@tanstack/react-router";

import { ActividadesModulo } from "@/components/actividades-modulo";

export const Route = createFileRoute("/_authenticated/cronogramas")({
  head: () => ({
    meta: [
      { title: "Cronogramas | MARINO ID" },
      { name: "description", content: "Cronograma de actividades de MARINO ID." },
      { property: "og:title", content: "Cronogramas | MARINO ID" },
      { property: "og:description", content: "Cronograma de actividades de MARINO ID." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Pagina,
});

function Pagina() {
  const { esAdmin } = Route.useRouteContext();
  return <ActividadesModulo tipo="cronograma" esAdmin={esAdmin} />;
}
