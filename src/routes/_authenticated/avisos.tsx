import { createFileRoute } from "@tanstack/react-router";

import { AvisosModulo } from "@/components/avisos-modulo";

export const Route = createFileRoute("/_authenticated/avisos")({
  head: () => ({
    meta: [
      { title: "Avisos | MARINO ID" },
      { name: "description", content: "Avisos institucionales generales y personales de MARINO ID." },
      { property: "og:title", content: "Avisos | MARINO ID" },
      { property: "og:description", content: "Avisos institucionales generales y personales de MARINO ID." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Pagina,
});

function Pagina() {
  const { esAdmin, userId } = Route.useRouteContext();
  return <AvisosModulo esAdmin={esAdmin} userId={userId} />;
}
