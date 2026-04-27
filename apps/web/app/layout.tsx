import type { Metadata } from "next";
import { Manrope, Newsreader } from "next/font/google";

import { FirebaseBootstrap } from "@/components/firebase/firebase-bootstrap";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: {
    default: "Election Clarity India",
    template: "%s | Election Clarity India",
  },
  description:
    "A beginner-first assistant for understanding India's election process without political persuasion.",
  metadataBase: new URL("https://electionclarity.in"),
  openGraph: {
    title: "Election Clarity India",
    description:
      "A beginner-first assistant for understanding India's election process without political persuasion.",
    type: "website",
    locale: "en_IN",
    siteName: "Election Clarity India",
  },
  twitter: {
    card: "summary_large_image",
    title: "Election Clarity India",
    description:
      "A beginner-first assistant for understanding India's election process without political persuasion.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${manrope.variable} ${newsreader.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <FirebaseBootstrap />
        <SiteHeader />
        <div id="main-content" tabIndex={-1} className="flex-1">
          {children}
        </div>
        <SiteFooter />
      </body>
    </html>
  );
}
