# Serendipity

A design-led, **local-only** indie book recommendation site.

Type any book title — mainstream or indie — and receive **three indie-published** companions matched by genre, themes, and a scored “web of vibes”. The atmosphere (palette, generative background, type roles, ambient sound) shifts with the book you enter or open.

No hosting or deploy is required. Everything runs on your machine.

**GitHub (private):** https://github.com/SteveDragon6402/serendipity

---

## Quick start (fresh clone — tested)

Prerequisites:

- **Node.js 20+** (Node 22 works)
- **npm** (ships with Node; this repo uses `package-lock.json`, not pnpm)
- Optional: **Ollama** only if you want to score *new* books with a local LLM. **Not required** to browse the shipped catalogue.

```bash
# 1. Clone
git clone https://github.com/SteveDragon6402/serendipity.git
cd serendipity

# 2. Install dependencies
npm install

# 3. Env (no secrets required for local browse)
cp .env.example .env

# 4. Build SQLite from the shipped catalogue snapshot + scores
#    (loads data/catalogues/serendipity-snapshot.jsonl — ~7MB, no API keys)
npm run setup

# 5. Start the app
npm run dev
```

Open **http://localhost:3000**.

Sales-call analysis lives at **http://localhost:3000/calls**. Put one Sarvam key in `.env` as `SARVAM_API_KEY`, then restart `npm run dev`. The same key covers transcription, English translation, and the call analysis.

`/calls` also shows Daily, Weekly, and Monthly director reports from stored calls, a phone lookup, a collector run, and WhatsApp dry-run. WhatsApp sending is **off** by default. See `docs/whatsapp-director-reports.md`.

### What `npm run setup` does

1. `db:migrate` — creates `data/serendipity.db`
2. `db:load-snapshot` — imports publishers, books, and vibe scores from `data/catalogues/serendipity-snapshot.jsonl`

You do **not** need to re-run scoring or ingest for a normal local run.

### Ollama — required or not?

| Goal | Ollama needed? |
| --- | --- |
| Run the site, search titles already in the catalogue, grow the tree | **No** |
| Score brand-new titles the snapshot doesn’t cover (optional enrichment) | Yes — see below |

Without Ollama, lookup still works for known books. Unknown titles may fall back to Open Library / Google Books bibliographic data and heuristic vibes (no API key required at low volume).

Optional local scoring:

```bash
ollama serve
ollama pull qwen2.5:3b   # or qwen2.5:7b if you have RAM
# .env already defaults to LLM_PROVIDER=ollama
npm run db:score -- --limit=20
```

### Optional Anthropic instead of Ollama

Edit `.env` (never commit real keys):

```bash
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
```

---

## What it does

1. **Landing** — brand + type a title.
2. **Tree** — centre book → exactly three indie branches; `+` grows another triad.
3. **Float → fullscreen → Back/Esc** — deep view without losing camera.
4. **Themes** — multi-design atmospheres (24 kept); usability chrome stays consistent.
5. **Sound** — CC0 ambient loops per theme mood, **off until you toggle it** (see `docs/MUSIC_LICENCES.md`).

---

## Indie publishers

Fitzcarraldo Editions · And Other Stories · Galley Beggar Press · Peirene Press · Tilted Axis Press · Influx Press · Salt Publishing · Daunt Books Publishing · Charco Press · Prototype Publishing · Dead Ink Books · Two Dollar Radio

Catalogues were collated as curated bibliographic data and merged into SQLite. Descriptions are **original paraphrases**, not wholesale jacket copy.

---

## Data in this repo

| Path | Purpose |
| --- | --- |
| `data/catalogues/serendipity-snapshot.jsonl` | Portable catalogue + vibe scores for `npm run setup` |
| `data/seed/` | Small seed JSON used by older seed scripts |
| `data/scores/` | Agent scoring artefacts / reports (Ollama **not** required to run the app) |
| `data/serendipity.db` | Local SQLite (gitignored — created by `setup`) |
| `.env` | Local secrets (gitignored). Set `SARVAM_API_KEY` here for `/calls` |
| `.env.example` | Safe template — copy to `.env` |
| `config/whatsapp-directors.json` | Director names, WhatsApp numbers, opt-in flags. No tokens. |
| `data/whatsapp/` | Local dry-run payloads and per-director delivery status (gitignored) |

---

## Scripts (common)

```bash
npm run dev                 # Next.js dev server → http://localhost:3000
npm run build && npm start  # production local
npm run setup               # migrate + load snapshot
npm run collector:run
npm run whatsapp:dry-run -- daily
npm run test:whatsapp
npm run test:reporting
npm run db:export-snapshot  # rewrite snapshot from current DB
npm run db:fix-authors     # optional: repair publisher-as-author rows via public sources
```

---

## Licence / privacy

Private repository. Local-only app — no deploy step in this README.
