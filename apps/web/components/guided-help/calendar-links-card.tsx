"use client";

import { CalendarPlus, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export interface GuidedHelpCalendarLink {
  id: string;
  label: string;
  dateLabel: string;
  href: string;
  sourceLabel: string;
  sourceUrl: string;
}

interface CalendarLinksCardProps {
  calendarLinks: GuidedHelpCalendarLink[];
}

export function CalendarLinksCard({ calendarLinks }: CalendarLinksCardProps) {
  return (
    <article className="rounded-[1.5rem] border border-border bg-background/80 p-5">
      <h3 className="flex items-center gap-2 font-serif text-2xl">
        <CalendarPlus className="size-5 text-accent" aria-hidden="true" />
        Calendar links
      </h3>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">
        Only verified official timeline records get Google Calendar actions.
      </p>
      <div className="mt-4 space-y-3">
        {calendarLinks.map((link) => (
          <Button key={link.id} asChild variant="outline" className="w-full justify-start">
            <a href={link.href} target="_blank" rel="noopener noreferrer">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              {link.label}: {link.dateLabel}
            </a>
          </Button>
        ))}
      </div>
    </article>
  );
}
