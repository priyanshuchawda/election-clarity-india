import Link from "next/link";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/guide", label: "Guide" },
  { href: "/timeline", label: "Timeline" },
  { href: "/candidates", label: "Candidates" },
  { href: "/simulator", label: "Simulator" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-6 py-4 sm:px-10 lg:px-14">
        <Link href="/" className="min-w-0">
          <p className="truncate text-xs font-semibold uppercase tracking-[0.24em] text-accent">
            Election Clarity India
          </p>
          <p className="truncate text-sm text-muted-foreground">
            Cloud Run live, official sources active
          </p>
        </Link>
        <nav aria-label="Primary" className="flex flex-wrap items-center gap-4 text-sm">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
