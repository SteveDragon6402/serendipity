/**
 * Detect non-book catalogue SKUs (calendars, posters, merch, stocking fillers)
 * that must not enter the indie recommendation pool.
 */
const TITLE_DENY =
  /\b(calendar|poster|stocking\s*filler|pamphlet|magazine|installation|bootleg|lp\b|12-inch|vinyl|kit\b|starter pack)\b/i;

const AUTHOR_AS_PRESS =
  /^(Dead Ink Books|Charco Press|Fitzcarraldo Editions|Prototype Publishing|Salt Publishing|Peirene Press|And Other Stories|Galley Beggar Press|Tilted Axis Press|Influx Press|Daunt Books|Two Dollar Radio)$/i;

export function isNonBookSku(title: string, author?: string | null): boolean {
  const t = (title || "").trim();
  const a = (author || "").trim();
  if (!t) return true;
  if (TITLE_DENY.test(t)) return true;
  // Author field is literally the press name and title looks like product packaging
  if (a && AUTHOR_AS_PRESS.test(a) && /^(Night Feed Kit|The Charco Starter Pack)$/i.test(t)) {
    return true;
  }
  // Pure merch: "… by Chris Petit" posters already caught by poster; extra: film night
  if (/\bfilm night\b/i.test(t)) return true;
  return false;
}
