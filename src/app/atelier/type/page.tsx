import type { CSSProperties } from "react";
import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  Instrument_Sans,
  Instrument_Serif,
  Newsreader,
} from "next/font/google";
import { THEMES } from "@/lib/themes/definitions";
import {
  FONT_FACES,
  THEME_FACE_OVERRIDES,
  THEME_TYPE_ORDER,
  resolveThemeTypography,
} from "@/lib/themes/typography";
import "./type-specimen.css";

export const metadata: Metadata = {
  title: "Type specimen · Serendipity atelier",
  robots: { index: false, follow: false },
};

/** System A display */
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--specimen-cormorant",
  display: "swap",
});

/** System B display + body (chosen) — optical size axis when available */
const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--specimen-newsreader",
  display: "swap",
});

/** System C display */
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--specimen-instrument-serif",
  display: "swap",
});

/** Shared UI grotesk for A + B (+ C UI) */
const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--specimen-instrument-sans",
  display: "swap",
});

const SYSTEMS = [
  {
    id: "a",
    name: "A · Indigo Press",
    displayVar: "var(--specimen-cormorant)",
    uiVar: "var(--specimen-instrument-sans)",
    displayLabel: "Cormorant Garamond",
    uiLabel: "Instrument Sans",
    chosen: false,
    note: "Refined current. High-contrast Garamond; hairlines fragile at tree size.",
  },
  {
    id: "b",
    name: "B · Optical Codex",
    displayVar: "var(--specimen-newsreader)",
    uiVar: "var(--specimen-instrument-sans)",
    displayLabel: "Newsreader",
    uiLabel: "Instrument Sans",
    chosen: true,
    note: "CHOSEN. Optical editorial serif + quiet neo-grotesk. OFL via next/font.",
  },
  {
    id: "c",
    name: "C · Matched Instrument",
    displayVar: "var(--specimen-instrument-serif)",
    uiVar: "var(--specimen-instrument-sans)",
    displayLabel: "Instrument Serif",
    uiLabel: "Instrument Sans",
    chosen: false,
    note: "Matched family. Soft contemporary; weaker weight ladder for hierarchy.",
  },
] as const;

const ROLES = [
  {
    className: "typo-wordmark",
    label: "Landing wordmark",
    text: "Serendipity",
    face: "display" as const,
  },
  {
    className: "typo-whisper",
    label: "Landing whisper",
    text: "Name any book. Three indie companions, grown by feel.",
    face: "ui" as const,
  },
  {
    className: "typo-typebar",
    label: "Type bar",
    text: "Normal People",
    face: "display" as const,
  },
  {
    className: "typo-chrome-mark",
    label: "Chrome mark",
    text: "Serendipity",
    face: "display" as const,
  },
  {
    className: "typo-tree-title",
    label: "Tree title",
    text: "Flights",
    face: "display" as const,
  },
  {
    className: "typo-tree-author",
    label: "Tree author",
    text: "Olga Tokarczuk",
    face: "ui" as const,
  },
  {
    className: "typo-float-h2",
    label: "Float H2",
    text: "The Lonely City",
    face: "display" as const,
  },
  {
    className: "typo-fullscreen-h1",
    label: "Fullscreen H1",
    text: "A Ghost in the Throat",
    face: "display" as const,
  },
  {
    className: "typo-quote",
    label: "Excerpt italic",
    text: "I am writing into the dark.",
    face: "display" as const,
  },
  {
    className: "typo-ui-sound",
    label: "UI · Sound",
    text: "Sound",
    face: "ui" as const,
  },
  {
    className: "typo-ui-plus",
    label: "UI · plus",
    text: "+",
    face: "ui" as const,
  },
] as const;

export default function TypeSpecimenPage() {
  const chosen = SYSTEMS.find((s) => s.chosen)!;

  return (
    <main
      className={[
        "type-specimen",
        cormorant.variable,
        newsreader.variable,
        instrumentSerif.variable,
        instrumentSans.variable,
      ].join(" ")}
    >
      <header className="type-specimen__header">
        <p className="type-specimen__kicker">Atelier · typography</p>
        <h1 className="type-specimen__title">Three pairing systems</h1>
        <p className="type-specimen__lede">
          Open-licence faces only (SIL OFL via{" "}
          <code>next/font/google</code>). Commercial foundries surveyed as
          direction. Full brief:{" "}
          <code>docs/design-research/11-typography.md</code>
        </p>
      </header>

      {/* Side-by-side wordmarks */}
      <section className="type-specimen__strip" aria-label="System survey strip">
        {SYSTEMS.map((sys) => (
          <article
            key={sys.id}
            className={
              sys.chosen
                ? "type-specimen__card type-specimen__card--chosen"
                : "type-specimen__card"
            }
            style={
              {
                ["--spec-display" as string]: sys.displayVar,
                ["--spec-ui" as string]: sys.uiVar,
              } as CSSProperties
            }
          >
            <p className="type-specimen__card-meta">
              {sys.name}
              {sys.chosen ? " · CHOSEN" : ""}
            </p>
            <p className="typo-wordmark typo-wordmark--compact">Serendipity</p>
            <p className="typo-whisper typo-whisper--compact">
              {sys.displayLabel} + {sys.uiLabel}
            </p>
            <p className="type-specimen__card-note">{sys.note}</p>
          </article>
        ))}
      </section>

      {/* Chosen ladder */}
      <section
        className="type-specimen__ladder"
        aria-label="Chosen system role ladder"
        style={
          {
            ["--spec-display" as string]: chosen.displayVar,
            ["--spec-ui" as string]: chosen.uiVar,
          } as CSSProperties
        }
      >
        <div className="type-specimen__ladder-head">
          <h2>Chosen · {chosen.name}</h2>
          <p>
            {chosen.displayLabel} (display / body) · {chosen.uiLabel} (UI).
            Scale matches the brief §4.
          </p>
        </div>

        <div className="type-specimen__panels">
          <div className="type-specimen__panel type-specimen__panel--void">
            <p className="type-specimen__panel-label">celestial tokens</p>
            {ROLES.map((role) => (
              <div key={role.className} className="type-specimen__row">
                <span className="type-specimen__role">{role.label}</span>
                <p className={role.className}>{role.text}</p>
              </div>
            ))}
          </div>

          <div className="type-specimen__panel type-specimen__panel--paper">
            <p className="type-specimen__panel-label">ink-paper tokens</p>
            {ROLES.map((role) => (
              <div key={`paper-${role.className}`} className="type-specimen__row">
                <span className="type-specimen__role">{role.label}</span>
                <p className={role.className}>{role.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        className="type-specimen__theme-map"
        aria-label="Per-theme OFL face map"
      >
        <div className="type-specimen__ladder-head">
          <h2>Per-theme faces</h2>
          <p>
            Distinctive OFL pairs via{" "}
            <code>THEME_FACE_OVERRIDES</code>. UI chrome locked to Instrument
            Sans. Registry: <code>src/lib/themes/typography.ts</code>.
          </p>
        </div>
        <div className="type-specimen__theme-table-wrap">
          <table className="type-specimen__theme-table">
            <thead>
              <tr>
                <th scope="col">Theme</th>
                <th scope="col">Display</th>
                <th scope="col">Body</th>
                <th scope="col">Licence</th>
              </tr>
            </thead>
            <tbody>
              {THEME_TYPE_ORDER.map((id) => {
                const type = resolveThemeTypography(id);
                const display = FONT_FACES[type.displayFace];
                const body = FONT_FACES[type.bodyFace];
                const override = THEME_FACE_OVERRIDES[id];
                return (
                  <tr key={id}>
                    <th scope="row">
                      {THEMES[id].label}
                      <span className="type-specimen__theme-id"> {id}</span>
                      {override ? null : (
                        <span className="type-specimen__theme-id"> · role</span>
                      )}
                    </th>
                    <td>{display.id}</td>
                    <td>{body.id}</td>
                    <td>
                      {display.licence}/{body.licence}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="type-specimen__footer">
        <p>
          Klim · Commercial Type · Frere-Jones = direction only. Fontshare
          (General Sans, Satoshi, Switzer…) = self-host path, not loaded here.
        </p>
        <p>
          <a href="/atelier">← theme atelier</a>
        </p>
      </footer>
    </main>
  );
}
