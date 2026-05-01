"use client";

import { Languages, MapPin } from "lucide-react";

export function NavigationBoundaryCard() {
  return (
    <article className="rounded-[1.5rem] border border-border bg-background/80 p-5">
      <h3 className="flex items-center gap-2 font-serif text-2xl">
        <MapPin className="size-5 text-accent" aria-hidden="true" />
        Navigation boundary
      </h3>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">
        Google Places is limited to verified official destinations. The assistant does not discover
        or assign a polling booth.
      </p>
      <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-panel px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
        <Languages className="size-3.5" aria-hidden="true" />
        Translation has explicit original-text fallback
      </p>
    </article>
  );
}
