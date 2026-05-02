import Link from "next/link";
import {
  ArrowRight,
  FileSearch,
  Landmark,
  Map,
  Route,
  Sparkles,
  Waypoints,
  Workflow,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const pillars = [
  {
    title: "Guided Voter Help",
    description:
      "Inspect one complete assistant workflow with context selection, citations, semantic FAQ fallback, translation, safe navigation, and Calendar links.",
    icon: Workflow,
    href: "/guided-help",
    cta: "Open Guided Flow",
  },
  {
    title: "Full Voter Journey",
    description:
      "Follow the complete process from election type and eligibility to registration, polling, counting, and help channels.",
    icon: Map,
    href: "/journey",
    cta: "Follow Journey",
  },
  {
    title: "Election Type Guide",
    description:
      "Separate Lok Sabha, Vidhan Sabha, Rajya Sabha, municipal, panchayat, and by-election processes before trusting dates.",
    icon: Landmark,
    href: "/election-types",
    cta: "Compare Types",
  },
  {
    title: "First-Time Voter Guide",
    description:
      "Break polling-day steps, required preparation, and common mistakes into plain language.",
    icon: Landmark,
    href: "/guide",
    cta: "Read the Guide",
  },
  {
    title: "Election Timeline Tracker",
    description:
      "Show where a voter is in the election lifecycle, from notification to counting and results.",
    icon: Route,
    href: "/timeline",
    cta: "View Timeline",
  },
  {
    title: "Candidate Explorer",
    description:
      "Point directly to official candidate-record sources and the declared fields voters can inspect there.",
    icon: FileSearch,
    href: "/candidates",
    cta: "Explore Candidates",
  },
  {
    title: "Scenario Simulator",
    description:
      "Ask common voter-process questions and get structured, safety-bounded answers backed by official source records.",
    icon: Waypoints,
    href: "/simulator",
    cta: "Try the Simulator",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-10 sm:px-10 lg:px-14">
      <section className="rounded-[2rem] border border-border/80 bg-panel/95 px-6 py-10 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)] sm:px-8 lg:px-10">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-3 py-1 text-sm font-medium text-muted-foreground">
            <Sparkles className="size-4 text-accent" aria-hidden="true" />
            Official source integration is active
          </div>
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-accent">
              Election Clarity India
            </p>
            <h1 className="max-w-4xl font-serif text-5xl leading-[1.05] tracking-tight text-foreground sm:text-6xl">
              Get guided election-process help, grounded in official sources.
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-muted-foreground">
              The assistant routes voter questions by context, explains timelines and polling-day
              steps, cites official records, and stays neutral when a question asks for political
              advice or unsupported local facts.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/guided-help">
                Open guided assistant
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/guide">Read first-time voter guide</Link>
            </Button>
          </div>
        </div>
      </section>

      <section
        id="pillars"
        className="grid gap-5 py-12 md:grid-cols-2 xl:grid-cols-3"
        aria-label="Product pillars"
      >
        <div className="space-y-3 md:col-span-2 xl:col-span-3">
          <h2 className="font-serif text-3xl leading-tight text-foreground sm:text-4xl">
            Core product pillars
          </h2>
          <p className="max-w-2xl text-sm leading-7 text-muted-foreground">
            Each pillar is intentionally bounded to process clarity, official references, and
            beginner-friendly guidance.
          </p>
        </div>
        {pillars.map(({ title, description, icon: Icon, href, cta }) => (
          <Card key={title} className="border-border/80 bg-panel/95">
            <CardHeader className="space-y-4">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-accent/12 text-accent">
                <Icon className="size-5" aria-hidden="true" />
              </div>
              <CardTitle className="text-xl">{title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-7 text-muted-foreground">{description}</p>
              <Button asChild variant="outline" className="mt-5">
                <Link href={href}>{cta}</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-5 rounded-[2rem] border border-border/80 bg-[#1b2430] px-6 py-8 text-white md:grid-cols-[1.3fr_0.7fr] md:px-8">
        <div className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-200">
            What to do next
          </p>
          <h2 className="font-serif text-3xl leading-tight sm:text-4xl">
            Pick the task that matches your election question.
          </h2>
          <p className="max-w-2xl text-sm leading-7 text-slate-300">
            Start with official source-backed guidance, then use the assistant when you need a
            neutral explanation of the process, timeline, records, or common myths.
          </p>
        </div>
        <div className="rounded-[1.5rem] border border-white/10 bg-white/6 p-5">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
            Common voter tasks
          </p>
          <ol className="mt-4 space-y-3 text-sm leading-6 text-slate-100">
            <li>Check where official voter-service and electoral-search links apply.</li>
            <li>Find the loaded election timeline for a state or constituency.</li>
            <li>Inspect candidate records without rankings, persuasion, or recommendations.</li>
          </ol>
        </div>
      </section>
    </main>
  );
}
