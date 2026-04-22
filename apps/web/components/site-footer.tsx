import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70 bg-background/85">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-5 text-sm text-muted-foreground sm:px-10 lg:px-14">
        <p>
          The current product flow uses official India election source records for targeted MVP
          guidance and lookup surfaces.
        </p>
        <p>
          The product is designed to explain process and records, not recommend who to vote for.
        </p>
        <div className="flex flex-wrap gap-4 pt-2 text-xs font-medium uppercase tracking-[0.16em] text-accent">
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms of Use</Link>
        </div>
      </div>
    </footer>
  );
}
