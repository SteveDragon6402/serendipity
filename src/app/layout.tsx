import type { Metadata } from "next";
import { Cormorant_Garamond, Outfit } from "next/font/google";
import { ThemeProvider } from "@/components/themes/ThemeProvider";
import { AmbientAudio } from "@/components/music/AmbientAudio";
import "./globals.css";

/** Editorial display — high-contrast serif, literary press feel (Fitzcarraldo / Faber adjacent). */
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-cormorant",
  display: "swap",
});

/** Refined grotesk for UI chrome — quiet, almost invisible next to the serif. */
const ui = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Serendipity",
  description:
    "Name any book. Three indie companions, grown by feel.",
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
          // Defaults only — ThemeProvider remaps these per theme (multi-design)
          ["--font-display" as string]:
            "var(--font-cormorant), 'Iowan Old Style', Georgia, serif",
          ["--font-body" as string]:
            "var(--font-cormorant), Georgia, serif",
          ["--font-ui" as string]:
            "var(--font-outfit), 'Avenir Next', system-ui, sans-serif",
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
