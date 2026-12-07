import { createFileRoute } from "@tanstack/react-router";

import { EventosModulo } from "@/components/eventos-modulo";

export const Route = createFileRoute("/_authenticated/eventos")({
  head: () => ({
    meta: [
      { title: "Eventos | MARINO ID" },
      { name: "description", content: "Eventos institucionales, fechas, lugares y responsables." },
      { property: "og:title", content: "Eventos | MARINO ID" },
      { property: "og:description", content: "Eventos institucionales, fechas, lugares y responsables." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Pagina,
});

function Pagina() {
  const { esAdmin } = Route.useRouteContext();
  return <EventosModulo esAdmin={esAdmin} />;
}
