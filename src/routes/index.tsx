import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/auth", replace: true });
  },
  head: () => ({
    meta: [
      { title: "MARINO ID | Tu salud en mis manos" },
      { name: "description", content: "Acceso a la gestión de los 32 cupos del salón." },
      { property: "og:title", content: "MARINO ID | Tu salud en mis manos" },
      { property: "og:description", content: "Acceso a la gestión de los 32 cupos del salón." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
