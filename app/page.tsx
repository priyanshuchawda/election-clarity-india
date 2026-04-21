import Link from "next/link";
import {
  ArrowRight,
  FileSearch,
  Landmark,
  Route,
  Sparkles,
  Waypoints,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const pillars = [
  {
    title: "First-Time Voter Guide",
    description:
      "Break polling-day steps, required preparation, and common mistakes into plain language.",
    icon: Landmark,
    href: "/guide",
  },
  {
    title: "Election Timeline Tracker",
    description:
      "Show where a voter is in the election lifecycle, from notification to counting and results.",
    icon: Route,
    href: "/timeline",
  },
  {
    title: "Candidate Explorer",
    description:
      "Show structured mock candidate records with neutral fields that will later map to affidavit-backed data.",
    icon: FileSearch,
    href: "/candidates",
  },
  {
    title: "Scenario Simulator",
    description:
      "Ask common voter-process questions and get structured, safety-bounded answers backed by mock data.",
    icon: Waypoints,
    href: "/simulator",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-10 sm:px-10 lg:px-14">
      <section className="rounded-[2rem] border border-border/80 bg-panel/95 px-6 py-10 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)] sm:px-8 lg:px-10">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-sm font-medium text-muted-foreground">
              <Sparkles className="size-4 text-accent" aria-hidden="true" />
              Phase 1 foundation is in progress
            </div>
            <div className="space-y-4">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-accent">
                Election Clarity India
              </p>
              <h1 className="max-w-4xl font-serif text-5xl leading-[1.05] tracking-tight text-foreground sm:text-6xl">
                Understand India&apos;s election process without the noise.
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-muted-foreground">
                A beginner-first assistant for election timelines, polling-day
                steps, scenario guidance, and official candidate information,
                designed to stay neutral and source-aware.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/guide">
                  Start with the guide
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="https://github.com/priyanshuchawda/election-clarity-india/issues/2">
                  View Phase 1 issue
                </Link>
              </Button>
            </div>
          </div>
          <div className="grid gap-3 rounded-[1.5rem] border border-border bg-background/85 p-5 lg:max-w-sm">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Guardrails
            </p>
            <ul className="space-y-3 text-sm leading-6 text-muted-foreground">
              <li>Official election sources will be the truth layer.</li>
              <li>Gemini will explain facts, not invent or rank them.</li>
              <li>No persuasion, endorsements, or vote recommendations.</li>
            </ul>
          </div>
        </div>
      </section>

      <section
        id="pillars"
        className="grid gap-5 py-12 md:grid-cols-2 xl:grid-cols-4"
        aria-label="Product pillars"
      >
        <div className="space-y-3 md:col-span-2 xl:col-span-4">
          <h2 className="font-serif text-3xl leading-tight text-foreground sm:text-4xl">
            Core product pillars
          </h2>
          <p className="max-w-2xl text-sm leading-7 text-muted-foreground">
            Each pillar is intentionally bounded to process clarity, official
            references, and beginner-friendly guidance.
          </p>
        </div>
        {pillars.map(({ title, description, icon: Icon, href }) => (
          <Card key={title} className="border-border/80 bg-panel/95">
            <CardHeader className="space-y-4">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-accent/12 text-accent">
                <Icon className="size-5" aria-hidden="true" />
              </div>
              <CardTitle className="text-xl">{title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-7 text-muted-foreground">
                {description}
              </p>
              <Button asChild variant="outline" className="mt-5">
                <Link href={href}>Open section</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-5 rounded-[2rem] border border-border/80 bg-[#1b2430] px-6 py-8 text-white md:grid-cols-[1.3fr_0.7fr] md:px-8">
        <div className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-200">
            Delivery method
          </p>
          <h2 className="font-serif text-3xl leading-tight sm:text-4xl">
            Built phase by phase with issue-linked PRs, tests, and verifiable
            milestones.
          </h2>
          <p className="max-w-2xl text-sm leading-7 text-slate-300">
            The current phase focuses on a stable engineering base. Mock India
            data, assistant flows, real source integration, and Firebase
            production wiring are intentionally sequenced after this foundation.
          </p>
        </div>
        <div className="rounded-[1.5rem] border border-white/10 bg-white/6 p-5">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
            Next milestones
          </p>
          <ol className="mt-4 space-y-3 text-sm leading-6 text-slate-100">
            <li>Mock India data is now the active delivery phase.</li>
            <li>Gemini integration will enter in Phase 3 with `.env.example`.</li>
            <li>Real ECI and affidavit-backed source data follow in Phase 4.</li>
          </ol>
        </div>
      </section>
    </main>
  );
}
