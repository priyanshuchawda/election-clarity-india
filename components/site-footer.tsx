export function SiteFooter() {
  return (
    <footer className="border-t border-border/70 bg-background/85">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-5 text-sm text-muted-foreground sm:px-10 lg:px-14">
        <p>
          Mock data is used for development in this phase. Real India election
          data will be integrated later from official sources.
        </p>
        <p>
          The product is designed to explain process and records, not recommend
          who to vote for.
        </p>
      </div>
    </footer>
  );
}

