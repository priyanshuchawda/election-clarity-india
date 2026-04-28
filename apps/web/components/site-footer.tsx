import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70 bg-background/85">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-5 text-sm text-muted-foreground sm:px-10 lg:px-14">
        <p>
          Official India election source records power this product&rsquo;s guidance and lookup
          surfaces.
        </p>
        <p>Designed to explain process and records — not recommend who to vote for.</p>
        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap gap-4 pt-2 text-xs font-medium uppercase tracking-[0.16em] text-accent"
        >
          <Link
            href="/privacy"
            className="underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms"
            className="underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            Terms of Use
          </Link>
        </nav>
      </div>
    </footer>
  );
}
