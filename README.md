# Serendipity

A design-led, local-only indie book recommendation site by **Aryan** (UK).

Type any book title — mainstream or indie — and receive **three indie-published** companions matched by genre, themes, and a scored “web of vibes”. The atmosphere of the site (typography, palette, generative background, ambient sound) shifts with the book you enter or open.

No hosting or deploy is required. Everything runs on your machine.

---

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Start Ollama and pull a local model (default provider — free, no API key)
ollama serve
ollama pull qwen2.5:3b
# Preferred when you have ~8GB+ RAM spare:
# ollama pull qwen2.5:7b
# ollama pull llama3.1:8b

# 3. Copy env and seed the SQLite database
cp .env.example .env
npm run setup

# 4. Run the site
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Optional: Anthropic instead of Ollama

```bash
# .env
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
```

Never commit real keys. `.env` is gitignored.

### Optional: enrich covers/subjects from Open Library

```bash
npm run db:ingest:openlibrary
```

Polite rate-limiting is built in. Safe to re-run.

---

## What it does

1. **Landing** — hyper-minimal: brand + search.
2. **Results** — three indie recommendations with plain-language “why”.
3. **Deep book page** — description, vibes, themes, reception summary, Bookshop.org UK + publisher links, further exploration.
4. **Themes** — default celestial night sky, plus 14 alternate atmospheres that animate and transition with the active book.
5. **Sound** — generative ambient Web Audio, **off until you toggle it**.

---

## Indie publishers (12)

Mostly UK presses with a strong editorial identity. Lolli Editions was considered but is on hiatus, so it was not included.

| Press | Why |
| --- | --- |
| **Fitzcarraldo Editions** (London) | International Booker house; austere literary fiction & essays |
| **And Other Stories** (Sheffield) | Cooperative; adventurous translated & English-language fiction |
| **Galley Beggar Press** (Norwich) | Small-but-mighty formal risk-takers |
| **Peirene Press** (London) | Contemporary European novellas |
| **Tilted Axis Press** (London) | Radical Asian & translated writing |
| **Influx Press** (London) | Place, weirdness, political edge |
| **Salt Publishing** (Cromer) | Bold fiction/poetry since 1999 |
| **Daunt Books Publishing** (London) | Elegant reissues + sharp originals |
| **Charco Press** (Edinburgh) | Outstanding Latin American literature in English |
| **Prototype Publishing** (London) | Experimental hybrids |
| **Dead Ink Books** (Liverpool) | Northern grit, literary nerve |
| **Two Dollar Radio** (Columbus, US) | Exceptional non-UK cult indie |

Catalogues were collated as curated bibliographic seed data (titles, authors, ISBNs where known, paraphrased descriptions, publisher URLs) and merged into SQLite with deduplicated IDs. Descriptions are **original paraphrases**, not wholesale jacket copy.

---

## Data sources & licences

| Source | Use in Serendipity | Licence / terms notes |
| --- | --- | --- |
| **Curated seed catalogues** | Core indie + sample mainstream titles, vibe scores | Original metadata compilation; paraphrased blurbs |
| **Open Library** search + works API + cover URLs | Lookup, enrichment, cover hotlinks | [Open Library data](https://openlibrary.org/developers/api) — bibliographic data largely public; covers linked, not re-hosted. User-Agent set. Respect rate limits. |
| **Google Books API** | Fallback lookup (works without a key at low volume) | [Google Books ToS](https://developers.google.com/books/terms) — display attribution via linked records; no bulk scraping |
| **Wikidata** | Optional future enrichment hook documented | [CC0](https://www.wikidata.org/wiki/Wikidata:Licensing) |
| **UCSD Book Graph / Goodreads-derived dumps** | **Not ingested** | Many Goodreads-derived research dumps restrict redistribution or derive from ToS-encumbered data. We document them as research references only and do **not** ship those files. |
| **Publisher websites** | Publisher page URLs in seed | Linked out; not scraped wholesale for copyrighted text |

**Robots / ToS:** ingest scripts hit documented public APIs with polite delays and a clear User-Agent. No Amazon links. Buy links use **uk.bookshop.org** (ISBN or search) and the publisher’s own page.

---

## Scoring & vibe web

Each book is scored 0–1 on:

`melancholy · wry · lyrical · propulsive · strange · cosy · political · intimate · austere · lush · eerie · playful · meditative · visceral`

Combined with genre overlap into an embedding vector. Indie candidates are ranked by cosine similarity (+ genre/theme overlap), with light publisher diversity. A sparse **vibe graph** (`vibe_edges`) stores each indie book’s top neighbours for exploration copy. Reception notes are short **summaries**, never wholesale copyrighted reviews.

When a title is missing locally, Serendipity queries Open Library → Google Books, then asks the LLM (or a heuristic fallback) to normalise genres/themes/vibes and **saves** the result to SQLite.

---

## Themes (15)

`celestial` (default), `ocean`, `forest`, `desert-dusk`, `rain-glass`, `tokyo-neon`, `ink-paper`, `botanical`, `aurora`, `candlelit-library`, `brutalist`, `fog-moor`, `volcanic`, `arctic-ice`, `orchard-dusk`

Each has its own generative canvas background, palette, display/body typography pairing, and ambient synthesis mood. `prefers-reduced-motion` freezes animation to a single frame and short-circuits transitions.

### Design references (studied, not copied)

- Editorial literary sites / independent publisher web presence (Fitzcarraldo, Charco, Daunt)
- Awwwards / Siteinspire editorial portfolios — typographic restraint, full-bleed atmosphere, minimal chrome
- Celestial / orbital visualisations and quiet generative art (canvas fields, not kitsch starfields)
- Print-led book design: wide margins, display serifs, numbered companions

Avoided: purple SaaS gradients, generic component-library cards, stock “AI startup” glow.

Fonts (open via `next/font`): Fraunces, Source Serif 4, DM Sans, Syne, Libre Baskerville, Literata.

Music: **generative Web Audio** (original oscillators + filtered noise). CC0/CC-BY external tracks were considered; generative audio keeps the project licence-clean offline. Attribution for the approach is on-site (sound toggle + About). Drop-in file support can be added later without changing the UX contract (sound remains off until toggled).

---

## Project scripts

| Command | Purpose |
| --- | --- |
| `npm run setup` / `npm run db:seed` | Migrate + seed SQLite + rebuild vibe graph |
| `npm run db:migrate` | Create tables only |
| `npm run db:ingest:openlibrary` | Enrich existing rows from Open Library |
| `npm run db:enrich:covers` | Prefer real Open Library cover images by title search |
| `npm run dev` | Next.js local server |
| `npm run build` && `npm start` | Production local run |

Database file: `data/serendipity.db` (gitignored; created by seed).

---

## Stack

- **Next.js 15** (App Router) + TypeScript + Tailwind CSS v4
- **SQLite** via `better-sqlite3` + Drizzle schema
- **Framer Motion** for UI motion
- **Canvas 2D** generative theme backgrounds
- **LLM layer**: provider-agnostic (`LLM_PROVIDER=ollama|anthropic`)

---

## Proposed (not built)

Ideas considered but intentionally not implemented in this pass:

- User accounts / reading lists
- Collaborative filtering from real checkout data
- Hosted deploy (Vercel/Fly) and CI ingest pipelines
- Full Open Library dump bulk import (multi-GB) — seed + API lookup covers the product loop locally
- Spotifying a licensed ambient catalogue

---

## Licence of this repo

Code: MIT (unless noted). Book metadata remains subject to upstream licences; covers are hotlinked.
