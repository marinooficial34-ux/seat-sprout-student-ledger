import { Link } from "@tanstack/react-router";
import { ArrowLeft, HeartPulse } from "lucide-react";

import { SignOutButton } from "@/components/sign-out-button";

export function AppHeader({ volver = true }: { volver?: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <Link to="/menu" className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <HeartPulse className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-xl font-semibold leading-none">MARINO ID</p>
            <p className="mt-1 hidden text-[10px] font-semibold tracking-widest text-muted-foreground sm:block">TU SALUD EN MIS MANOS</p>
          </div>
        </Link>
        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          {volver && (
            <Link to="/menu" className="inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium hover:bg-accent">
              <ArrowLeft className="size-4" /> Menú
            </Link>
          )}
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
