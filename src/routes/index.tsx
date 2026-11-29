import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/auth", replace: true });
  },
  head: () => ({
    meta: [
      { title: "Salón 32 | Gestión de cupos" },
      { name: "description", content: "Acceso a la gestión de los 32 cupos del salón." },
      { property: "og:title", content: "Salón 32 | Gestión de cupos" },
      { property: "og:description", content: "Acceso a la gestión de los 32 cupos del salón." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
