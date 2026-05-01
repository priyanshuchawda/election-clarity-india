import type { AssistantResponse } from "@/lib/ai/types";

import { formatSourceConfidenceStatus } from "./simulator-utils";

export function SourceConfidencePanel({
  sourceConfidence,
}: {
  sourceConfidence: NonNullable<AssistantResponse["sourceConfidence"]>;
}) {
  return (
    <section
      aria-label="Source confidence"
      className="mt-4 rounded-[1.25rem] border border-border bg-background/80 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="font-semibold text-foreground">{sourceConfidence.label}</h4>
        <span className="rounded-full border border-border bg-panel px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {formatSourceConfidenceStatus(sourceConfidence.status)}
        </span>
      </div>
      <p className="mt-3 leading-7 text-muted-foreground">{sourceConfidence.detail}</p>
      {sourceConfidence.checkedAt ? (
        <p className="mt-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
          Checked {sourceConfidence.checkedAt}
        </p>
      ) : null}
    </section>
  );
}
