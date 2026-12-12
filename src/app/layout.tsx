import type { Metadata } from "next";
import { Instrument_Sans, Newsreader } from "next/font/google";
import { ThemeProvider } from "@/components/themes/ThemeProvider";
import { AmbientAudio } from "@/components/music/AmbientAudio";
import "./globals.css";

/**
 * Chosen pairing (docs/design-research/11-typography.md):
 * Newsreader (optical editorial) + Instrument Sans (quiet UI).
 * OFL via next/font/google. Themes may remap roles (multi-design).
 */
const display = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const ui = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-instrument-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Serendipity",
  description: "Name any book. Three indie companions, grown by feel.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-GB" className={`${display.variable} ${ui.variable}`}>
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
