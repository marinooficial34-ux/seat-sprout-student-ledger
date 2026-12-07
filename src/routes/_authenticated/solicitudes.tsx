import { createFileRoute } from "@tanstack/react-router";

import { SolicitudesModulo } from "@/components/solicitudes-modulo";

export const Route = createFileRoute("/_authenticated/solicitudes")({
  head: () => ({
    meta: [
      { title: "Solicitudes | MARINO ID" },
      { name: "description", content: "Solicitudes institucionales y cambios de horario con aprobación." },
      { property: "og:title", content: "Solicitudes | MARINO ID" },
      { property: "og:description", content: "Solicitudes institucionales y cambios de horario con aprobación." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Pagina,
});

function Pagina() {
  const { esAdmin } = Route.useRouteContext();
  return <SolicitudesModulo esAdmin={esAdmin} />;
}
