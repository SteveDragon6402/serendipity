import type { Metadata } from "next";
import {
  Fraunces,
  Source_Serif_4,
  DM_Sans,
  Syne,
  Libre_Baskerville,
  Literata,
} from "next/font/google";
import { ThemeProvider } from "@/components/themes/ThemeProvider";
import { AmbientAudio } from "@/components/music/AmbientAudio";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

const libre = Libre_Baskerville({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-libre",
  display: "swap",
});

const literata = Literata({
  subsets: ["latin"],
  variable: "--font-literata",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Serendipity — indie book recommendations",
  description:
    "Name any book. Receive three indie-published companions matched by genre, mood, and vibe.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-GB"
      className={`${fraunces.variable} ${sourceSerif.variable} ${dmSans.variable} ${syne.variable} ${libre.variable} ${literata.variable}`}
    >
      <body
        style={{
          // Wire next/font CSS variables into the design tokens
          ["--font-display" as string]: "var(--font-fraunces), Georgia, serif",
          ["--font-body" as string]: "var(--font-source-serif), Georgia, serif",
          ["--font-ui" as string]: "var(--font-dm-sans), system-ui, sans-serif",
        }}
      >
        <ThemeProvider>
          <AmbientAudio />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
