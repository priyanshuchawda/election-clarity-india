"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/guided-help", label: "Guided" },
  { href: "/journey", label: "Journey" },
  { href: "/election-types", label: "Types" },
  { href: "/guide", label: "Guide" },
  { href: "/timeline", label: "Timeline" },
  { href: "/candidates", label: "Candidates" },
  { href: "/simulator", label: "Simulator" },
];

export function SiteHeader() {
  const pathname = usePathname() ?? "/";

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-6 py-4 sm:px-10 lg:px-14">
        <Link href="/" className="min-w-0 group" aria-label="Election Clarity India — Home">
          <p
            translate="no"
            className="truncate text-xs font-semibold uppercase tracking-[0.24em] text-accent transition-opacity group-hover:opacity-80"
          >
            Election Clarity India
          </p>
          <p className="truncate text-sm text-muted-foreground">
            Understand India&apos;s elections, clearly.
          </p>
        </Link>
        <nav aria-label="Primary navigation" className="flex flex-wrap items-center gap-4 text-sm">
          {navItems.map((item) => {
            const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`font-medium transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm px-1 ${
                  isActive ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
