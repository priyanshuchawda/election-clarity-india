import { mockElectionDataset } from "@/lib/election/mock-data";

export default function CandidatesPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10 sm:px-10 lg:px-14">
      <section className="rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)]">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent">
          Candidate explorer
        </p>
        <h1 className="mt-3 font-serif text-5xl leading-tight tracking-tight">
          Structured candidate information, kept neutral by design.
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
          These are mock records for development only. The final experience will
          replace them with source-backed India candidate filings and clear
          affidavit links without ranking or recommendation.
        </p>
      </section>

      <section className="overflow-hidden rounded-[2rem] border border-border/80 bg-panel/95">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left">
            <thead className="bg-background/70 text-sm uppercase tracking-[0.14em] text-muted-foreground">
              <tr>
                <th className="px-5 py-4">Candidate</th>
                <th className="px-5 py-4">Party</th>
                <th className="px-5 py-4">Constituency</th>
                <th className="px-5 py-4">Education</th>
                <th className="px-5 py-4">Declared cases</th>
                <th className="px-5 py-4">Assets</th>
                <th className="px-5 py-4">Reference</th>
              </tr>
            </thead>
            <tbody>
              {mockElectionDataset.candidates.map((candidate) => (
                <tr key={candidate.id} className="border-t border-border/80 align-top">
                  <td className="px-5 py-4">
                    <p className="font-semibold">{candidate.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {candidate.profession}
                    </p>
                  </td>
                  <td className="px-5 py-4">{candidate.party}</td>
                  <td className="px-5 py-4">{candidate.constituency}</td>
                  <td className="px-5 py-4">{candidate.education}</td>
                  <td className="px-5 py-4">
                    {candidate.declaredCriminalCases}
                  </td>
                  <td className="px-5 py-4">{candidate.declaredAssets}</td>
                  <td className="px-5 py-4">
                    <a
                      className="font-semibold text-accent underline-offset-4 hover:underline"
                      href={candidate.affidavitUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Affidavit portal
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

