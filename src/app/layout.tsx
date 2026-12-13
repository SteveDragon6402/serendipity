import type { Metadata, Viewport } from "next";
import {
  Alegreya,
  Alegreya_Sans,
  Archivo,
  Barlow_Condensed,
  Bitter,
  Bodoni_Moda,
  Bricolage_Grotesque,
  Chakra_Petch,
  Crimson_Pro,
  DM_Sans,
  EB_Garamond,
  Fraunces,
  Gilda_Display,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Instrument_Sans,
  Instrument_Serif,
  Libre_Baskerville,
  Literata,
  Lora,
  Newsreader,
  Oswald,
  Petrona,
  Playfair_Display,
  Source_Serif_4,
  Space_Grotesk,
  Spectral,
  Syne,
  Unbounded,
  Young_Serif,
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

const libreBaskerville = Libre_Baskerville({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal"],
  variable: "--font-libre-baskerville",
  display: "swap",
});

const sourceSerif4 = Source_Serif_4({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-source-serif-4",
  display: "swap",
});

const spectral = Spectral({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-spectral",
  display: "swap",
});

const bodoniModa = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-bodoni-moda",
  display: "swap",
});

const syne = Syne({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-syne",
  display: "swap",
});

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-eb-garamond",
  display: "swap",
});

const youngSerif = Young_Serif({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-young-serif",
  display: "swap",
});

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-unbounded",
  display: "swap",
});

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-archivo",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
});

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-oswald",
  display: "swap",
});

const alegreyaSans = Alegreya_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  style: ["normal", "italic"],
  variable: "--font-alegreya-sans",
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair-display",
  display: "swap",
});

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bricolage-grotesque",
  display: "swap",
});

const petrona = Petrona({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-petrona",
  display: "swap",
});

const bitter = Bitter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-bitter",
  display: "swap",
});

const chakraPetch = Chakra_Petch({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-chakra-petch",
  display: "swap",
});

const gildaDisplay = Gilda_Display({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-gilda-display",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

const alegreya = Alegreya({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  style: ["normal", "italic"],
  variable: "--font-alegreya",
  display: "swap",
});

const crimsonPro = Crimson_Pro({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-crimson-pro",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Serendipity",
  description: "Name any book. Three indie companions, grown by feel.",
};

/** Safe-area insets for 375 / notched phones (float footer, chrome, Back). */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const fontVars = [
  newsreader.variable,
  instrumentSans.variable,
  instrumentSerif.variable,
  fraunces.variable,
  literata.variable,
  spaceGrotesk.variable,
  plexMono.variable,
  libreBaskerville.variable,
  sourceSerif4.variable,
  spectral.variable,
  bodoniModa.variable,
  syne.variable,
  ebGaramond.variable,
  youngSerif.variable,
  unbounded.variable,
  archivo.variable,
  ibmPlexSans.variable,
  lora.variable,
  oswald.variable,
  alegreyaSans.variable,
  playfairDisplay.variable,
  bricolageGrotesque.variable,
  petrona.variable,
  bitter.variable,
  chakraPetch.variable,
  gildaDisplay.variable,
  barlowCondensed.variable,
  alegreya.variable,
  crimsonPro.variable,
  dmSans.variable,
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
            "var(--font-literata), Georgia, serif",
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
