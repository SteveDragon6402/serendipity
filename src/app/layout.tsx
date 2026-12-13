import type { Metadata } from "next";
import {
  Fraunces,
  IBM_Plex_Mono,
  Instrument_Sans,
  Instrument_Serif,
  Literata,
  Newsreader,
  Space_Grotesk,
} from "next/font/google";
import { ThemeProvider } from "@/components/themes/ThemeProvider";
import { AmbientAudio } from "@/components/music/AmbientAudio";
import "./globals.css";

/**
 * Multi-design type stacks (OFL via next/font/google).
 * Default literary pairing: Newsreader + Instrument Sans.
 * Face registry + per-theme resolution: `src/lib/themes/typography.ts`.
 * Add new OFL faces here, then map via THEME_FACE_OVERRIDES / role tables.
 */
const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

const literata = Literata({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-literata",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Serendipity",
  description: "Name any book. Three indie companions, grown by feel.",
};

const fontVars = [
  newsreader.variable,
  instrumentSans.variable,
  instrumentSerif.variable,
  fraunces.variable,
  literata.variable,
  spaceGrotesk.variable,
  plexMono.variable,
].join(" ");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-GB" className={fontVars}>
      <body
        style={{
          ["--font-display" as string]:
            "var(--font-newsreader), 'Iowan Old Style', Georgia, serif",
          ["--font-body" as string]:
            "var(--font-newsreader), Georgia, serif",
          ["--font-ui" as string]:
            "var(--font-instrument-sans), 'Avenir Next', system-ui, sans-serif",
          ["--control-radius" as string]: "999px",
          ["--control-border" as string]:
            "color-mix(in srgb, var(--fg) 16%, transparent)",
          ["--display-tracking" as string]: "-0.02em",
          ["--display-weight" as string]: "500",
          ["--title-tracking" as string]: "0em",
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
