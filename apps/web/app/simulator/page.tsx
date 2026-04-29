import { SimulatorPlayground } from "@/components/simulator/simulator-playground";

const sampleQuestions = [
  "What happens if my name is missing on polling day?",
  "Explain VVPAT in simple words.",
  "How do I check candidate affidavits?",
];

export default function SimulatorPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10 sm:px-10 lg:px-14">
      <section className="rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)]">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent">
          Scenario simulator
        </p>
        <h1 className="mt-3 max-w-4xl font-serif text-5xl leading-tight tracking-tight">
          Ask a voter-process question and inspect the structured assistant response.
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
          This phase uses safety classification, official-source-backed response shaping, and
          optional Gemini enhancement when a real API key is configured locally. Maps links, when
          available, are navigation aids for official destinations, not civic authority.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {sampleQuestions.map((question) => (
            <span
              key={question}
              className="rounded-full border border-border bg-background/80 px-4 py-2 text-sm text-muted-foreground"
            >
              {question}
            </span>
          ))}
        </div>
      </section>

      <SimulatorPlayground />
    </main>
  );
}
