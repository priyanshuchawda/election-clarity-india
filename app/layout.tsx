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
  title: "Election Clarity India",
  description:
    "A beginner-first assistant for understanding India's election process without political persuasion.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <FirebaseBootstrap />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
