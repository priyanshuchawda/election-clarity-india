const privacySections = [
  {
    title: "Information we process",
    body: [
      "The product primarily processes the question text you submit to the assistant and the minimal request metadata needed to protect the public API surface.",
      "We do not ask users to create accounts for the current MVP flow, and the product is not designed to collect sensitive personal identity documents.",
    ],
  },
  {
    title: "How the information is used",
    body: [
      "Question content is used to generate election-process guidance, refusal responses, or source-backed assistant output.",
      "Operational telemetry is used to understand runtime path, failures, and abuse pressure without logging secrets.",
    ],
  },
  {
    title: "Third-party services",
    body: [
      "Gemini powers the assistant explanation layer on the server side.",
      "Google Cloud Run and related Google Cloud configuration are used for hosting and production configuration delivery.",
      "Firebase is used for client-side platform integrations, not as the server trust boundary.",
    ],
  },
  {
    title: "Data handling boundaries",
    body: [
      "Assistant responses are marked no-store, and the API applies request-size limits, optional origin allowlisting, and rate limiting.",
      "This product is intended for election education and official-source navigation, not for storing personal records or confidential submissions.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-6 py-10 sm:px-10 lg:px-14">
      <section className="rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)]">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent">Legal</p>
        <h1 className="mt-3 font-serif text-5xl leading-tight tracking-tight">Privacy Policy</h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
          This policy explains the current MVP data-handling posture for Election Clarity India.
        </p>
        <p className="mt-3 text-sm font-medium text-accent">Last updated: April 22, 2026</p>
      </section>

      <section className="grid gap-5">
        {privacySections.map((section) => (
          <article
            key={section.title}
            className="rounded-[1.75rem] border border-border/80 bg-panel/95 p-8"
          >
            <h2 className="font-serif text-3xl">{section.title}</h2>
            <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground">
              {section.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
