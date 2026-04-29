import type { Metadata } from "next";
import { Manrope, Newsreader } from "next/font/google";
import { connection } from "next/server";

import { FirebaseBootstrap } from "@/components/firebase/firebase-bootstrap";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Election Clarity India",
    template: "%s | Election Clarity India",
  },
  description:
    "A beginner-first assistant for understanding India\u2019s election process without political persuasion.",
  metadataBase: new URL("https://electionclarity.in"),
  openGraph: {
    title: "Election Clarity India",
    description:
      "A beginner-first assistant for understanding India\u2019s election process without political persuasion.",
    type: "website",
    locale: "en_IN",
    siteName: "Election Clarity India",
  },
  twitter: {
    card: "summary_large_image",
    title: "Election Clarity India",
    description:
      "A beginner-first assistant for understanding India\u2019s election process without political persuasion.",
  },
  other: {
    "theme-color": "#f8f3e8",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();

  return (
    <html lang="en-IN" className={`${manrope.variable} ${newsreader.variable} h-full antialiased`}>
      <head>
        {/* Native dark-mode scrollbar + input colors */}
        <meta name="theme-color" content="#f8f3e8" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#0f1720" media="(prefers-color-scheme: dark)" />
        {/* Preconnect to font CDN for faster load */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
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
