import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main
      id="not-found"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-16"
    >
      <div className="w-full rounded-[2rem] border border-border/80 bg-panel/95 p-8 shadow-[0_20px_80px_-40px_rgba(10,35,66,0.45)] sm:p-10">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="font-serif text-2xl text-foreground">Page not found</h1>
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800 dark:bg-slate-900/30 dark:text-slate-300">
              404
            </span>
          </div>
          <p className="text-sm leading-7 text-muted-foreground">
            The page you&apos;re looking for doesn&apos;t exist or has been moved. Try going back to
            the home page to find what you need.
          </p>
          <div className="pt-2">
            <Button asChild>
              <Link href="/">Go to home page</Link>
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
