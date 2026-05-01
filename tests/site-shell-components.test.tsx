import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { vi } from "vitest";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    className,
  }: {
    children: React.ReactNode;
    href: string;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

describe("site shell components", () => {
  it("renders the primary site header navigation", () => {
    render(<SiteHeader />);

    expect(screen.getByText(/election clarity india/i)).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: /primary/i })).toBeInTheDocument();

    for (const label of [
      "Home",
      "Guided",
      "Journey",
      "Types",
      "Guide",
      "Timeline",
      "Candidates",
      "Simulator",
    ]) {
      expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
    }
  });

  it("renders the site footer legal links", () => {
    render(<SiteFooter />);

    expect(screen.getByText(/official india election source records/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /privacy policy/i })).toHaveAttribute(
      "href",
      "/privacy",
    );
    expect(screen.getByRole("link", { name: /terms of use/i })).toHaveAttribute("href", "/terms");
  });

  it("renders button and card primitives with their children", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Component test card</CardTitle>
        </CardHeader>
        <CardContent>
          <Button>Press me</Button>
        </CardContent>
      </Card>,
    );

    expect(screen.getByRole("heading", { name: /component test card/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /press me/i })).toBeInTheDocument();
  });

  it("supports button asChild rendering", () => {
    const markup = renderToStaticMarkup(
      <Button asChild>
        <a href="/guide">Open guide</a>
      </Button>,
    );
    const document = new DOMParser().parseFromString(`<!doctype html>${markup}`, "text/html");

    expect(document.querySelector('a[href="/guide"]')?.textContent).toBe("Open guide");
  });
});
