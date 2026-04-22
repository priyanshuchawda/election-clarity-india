import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("legal pages", () => {
  it("renders the privacy policy page with product-specific data handling copy", async () => {
    const { default: PrivacyPage } = await import("@/app/privacy/page");

    render(<PrivacyPage />);

    expect(screen.getByRole("heading", { name: /privacy policy/i })).toBeInTheDocument();
    expect(screen.getByText(/Gemini powers the assistant explanation layer/i)).toBeInTheDocument();
    expect(
      screen.getByText(/request-size limits, optional origin allowlisting, and rate limiting/i),
    ).toBeInTheDocument();
  });

  it("renders the terms page with use-boundary copy", async () => {
    const { default: TermsPage } = await import("@/app/terms/page");

    render(<TermsPage />);

    expect(screen.getByRole("heading", { name: /terms of use/i })).toBeInTheDocument();
    expect(screen.getByText(/not the Election Commission of India/i)).toBeInTheDocument();
    expect(screen.getByText(/not intended to tell users who to vote for/i)).toBeInTheDocument();
  });

  it("exposes privacy and terms links in the shared footer", async () => {
    const { SiteFooter } = await import("@/components/site-footer");
    const markup = renderToStaticMarkup(<SiteFooter />);
    const document = new DOMParser().parseFromString(`<!doctype html>${markup}`, "text/html");

    expect(document.querySelector('a[href="/privacy"]')?.textContent).toMatch(/privacy policy/i);
    expect(document.querySelector('a[href="/terms"]')?.textContent).toMatch(/terms of use/i);
  });
});
