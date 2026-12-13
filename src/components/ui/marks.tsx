import type { ReactNode, SVGProps } from "react";

type MarkProps = {
  children: ReactNode;
  className?: string;
};

/** Decorative mark inside a labelled control — hide from AT when redundant. */
export function Mark({ children, className }: MarkProps) {
  return (
    <span className={className ?? "serp-glyph"} aria-hidden="true">
      {children}
    </span>
  );
}

type GlyphProps = Omit<SVGProps<SVGSVGElement>, "children">;

const glyphDefaults = {
  viewBox: "0 0 16 16",
  width: 16,
  height: 16,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.15,
  strokeLinecap: "square" as const,
  strokeLinejoin: "miter" as const,
  "aria-hidden": true as const,
  focusable: false as const,
};

/** Hairline custom marks — not a stock pack; stroke 1.15, theme via currentColor. */
export function GlyphArrowRight({ className, ...rest }: GlyphProps) {
  return (
    <svg className={className} {...glyphDefaults} {...rest}>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

export function GlyphArrowLeft({ className, ...rest }: GlyphProps) {
  return (
    <svg className={className} {...glyphDefaults} {...rest}>
      <path d="M13 8H3M7 4L3 8l4 4" />
    </svg>
  );
}

export function GlyphPlus({ className, ...rest }: GlyphProps) {
  return (
    <svg className={className} {...glyphDefaults} {...rest}>
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}

/** Word / busy tokens — prefer words for Sound & Close; glyphs only where words fail. */
export const Marks = {
  busy: "…",
  closeWord: "Close",
  soundOff: "Sound",
  soundOn: "Sound on",
  backWord: "Back",
} as const;
