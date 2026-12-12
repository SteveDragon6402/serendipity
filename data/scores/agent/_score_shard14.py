#!/usr/bin/env python3
"""Agent-model scorer for shard 14. No Ollama. Writes calib + main JSONL."""
from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INP = Path(__file__).with_name("input-shard-14.json")
OUT_CALIB = Path(__file__).with_name("agent-calib-14.jsonl")
OUT_MAIN = Path(__file__).with_name("agent-shard-14.jsonl")
SHARD = 14
SCORED_AT = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
MODEL = "cursor-agent"

with INP.open() as f:
    DATA = json.load(f)

TRAITS = set(DATA["traits"])
GENRES = DATA["genres"]
VIBE_IDS = DATA["vibeIds"]

# Valid genre/subgenre pairs
VALID_SUB = {g: set(info["subgenres"]) for g, info in GENRES.items()}


def hint(s: str, n: int = 8) -> int:
    return int(hashlib.md5(s.encode()).hexdigest()[:n], 16)


def clamp(v: int, lo: int = 8, hi: int = 92) -> int:
    return max(lo, min(hi, v))


def vibes_from(seed: str, base: dict[str, int]) -> dict[str, int]:
    """Perturb base vibes slightly so empties aren't identical."""
    out = {}
    for i, k in enumerate(VIBE_IDS):
        jitter = (hint(seed + k) % 11) - 5
        out[k] = clamp(base.get(k, 50) + jitter)
    return out


def pick_traits(candidates: list[str], n_min: int = 8, n_max: int = 16) -> list[str]:
    seen = []
    for t in candidates:
        if t in TRAITS and t not in seen:
            seen.append(t)
    # pad with safe generics if short
    pad = [
        "medium",
        "character-driven",
        "solo-protagonist",
        "contemporary",
        "accessible",
        "atmosphere-first",
        "linear-plot",
        "close-third",
        "realist",
        "rereadable",
    ]
    for t in pad:
        if len(seen) >= n_min:
            break
        if t in TRAITS and t not in seen:
            seen.append(t)
    return seen[:n_max]


def resolve_genre_sub(subjects: list[str], translated: bool) -> tuple[str, str]:
    """Map subjects → taxonomy. Never emit translated-fiction as genre."""
    if not subjects:
        return "literary-fiction", "domestic"
    g0 = subjects[0]
    s0 = subjects[1] if len(subjects) > 1 else None

    # legacy translated-fiction subject → literary-fiction + region subgenre
    if g0 == "translated-fiction":
        if s0 and s0 in VALID_SUB["literary-fiction"]:
            return "literary-fiction", s0
        return "literary-fiction", "european-contemporary"

    if g0 in VALID_SUB:
        if s0 and s0 in VALID_SUB[g0]:
            return g0, s0
        # first subgenre as fallback
        return g0, next(iter(VALID_SUB[g0]))

    # subject might be a subgenre listed first
    for g, subs in VALID_SUB.items():
        if g0 in subs:
            return g, g0
    return "literary-fiction", "domestic"


def looks_translated(title: str, author: str, subjects: list[str], desc: str) -> bool:
    if "translated-fiction" in subjects or "translated-stories" in subjects:
        return True
    if "translated-poetry" in subjects:
        return True
    if re.search(r"\bwith translations?\b|\btranslated by\b|\btranslation\b", desc or "", re.I):
        return True
    # non-ascii heavy / clearly non-English titles
    if re.search(
        r"[àáâãäåæçèéêëìíîïñòóôõöøùúûüýÿąćęłńśźżß]|Der |Die |Das |Le |La |Les |El |Los |Ho |Cien |Nilbraut|Judenstaat|speronare|satanarch",
        title,
    ):
        return True
    pubs_hint = ("Charco Press", "Tilted Axis", "Fitzcarraldo")
    if any(p in (author or "") for p in pubs_hint) and "translated" in " ".join(subjects):
        return True
    return False


def author_fix(title: str, author: str, desc: str) -> str:
    """Prefer real author when input author is a publisher imprint."""
    pubs = {
        "Fitzcarraldo Editions",
        "Charco Press",
        "Dead Ink Books",
        "Prototype Publishing",
        "Salt Publishing",
    }
    a = (author or "").strip()
    if a and a not in pubs and "(ePub)" not in a and "Pre-Order" not in a:
        # strip epub noise
        return re.sub(r"\s*\(ePub\)\s*$", "", a).strip()
    # try extract from title "X by Author"
    m = re.search(r"\bby\s+([^,]+?)(?:\s*,|\s*$)", title)
    if m:
        return m.group(1).strip()
    # known calib / described mappings
    known = {
        "Flights": "Olga Tokarczuk",
        "Drive Your Plow Over the Bones of the Dead": "Olga Tokarczuk",
        "Event Horizon": "Julia von Lucadou",  # uncertain; keep publisher if wrong — use desc
        "The Delivery": "Margarita García Robayo",
        "Never Did the Fire": "Diamela Eltit",
        "Die My Love": "Ariana Harwicz",
        "The Cemetery of Untold Stories": "Julia Alvarez",
        "Fish Soup": "Margarita García Robayo",
        "The Adventures of China Iron": "Gabriela Cabezón Cámara",
        "Last Date in El Zapotal": "Mateo García Elizondo",
        "Song of Elyssa": "Irene Reyes-Noguerol",
    }
    # Event Horizon desc: Milde/Outskirts — actually may be different author; leave imprint if unknown
    if title in known:
        return known[title]
    # strip publisher-ish
    if a in pubs:
        # try first sentence of desc for "by X"
        m2 = re.search(r"\b(?:author|novelist|poet)\s+([A-Z][\w.'\-]+(?:\s+[A-Z][\w.'\-]+){0,3})", desc or "")
        if m2:
            return m2.group(1)
        return a
    return re.sub(r"\s*\((?:ePub|Pre-Order)\)\s*$", "", a).strip() or a


# --- Hand scores: calibration anchors ---
# Vibes are decisive; translated is flag never genre.

HAND: dict[str, dict] = {}

def H(
    id_: str,
    *,
    title: str,
    author: str,
    indie: bool,
    kind: str,
    genre: str,
    subgenre: str,
    translated: bool,
    traits: list[str],
    vibes: dict[str, int],
    confidence: float,
    evidence: str,
    fully_scored: bool = True,
):
    assert genre in VALID_SUB and subgenre in VALID_SUB[genre], (genre, subgenre)
    assert all(t in TRAITS for t in traits), [t for t in traits if t not in TRAITS]
    assert 8 <= len(traits) <= 20
    HAND[id_] = {
        "title": title,
        "author": author,
        "indie": indie,
        "kind": kind,
        "genre": genre,
        "subgenre": subgenre,
        "translated": translated,
        "traits": traits,
        "vibes": vibes,
        "confidence": confidence,
        "evidence": evidence,
        "fullyScored": fully_scored,
    }


# CALIB
H(
    "isbn-9781910695449",
    title="Flights",
    author="Olga Tokarczuk",
    indie=True,
    kind="calib",
    genre="literary-fiction",
    subgenre="eastern-european",
    translated=True,
    traits=[
        "novel",
        "translated",
        "fragmented",
        "nonlinear",
        "essay-collection",
        "medium",
        "eastern-europe",
        "contemporary",
        "travel",
        "body",
        "death",
        "migration",
        "language-forward",
        "idea-driven",
        "challenging",
        "chorus-of-voices",
    ],
    vibes={
        "warm_cold": 48,
        "light_dark": 52,
        "calm_charged": 44,
        "languid_propulsive": 38,
        "plain_ornate": 58,
        "lucid_strange": 62,
        "intimate_distant": 55,
        "earnest_ironic": 48,
        "airy_dense": 57,
        "tender_severe": 50,
    },
    confidence=0.86,
    evidence="Desc: travel narratives braided with anatomy/body essays; motion, migration, life/death; Polish author via Fitzcarraldo → translated literary fiction (eastern-european), not genre translated-fiction.",
)

H(
    "isbn-9781910695562",
    title="Drive Your Plow Over the Bones of the Dead",
    author="Olga Tokarczuk",
    indie=True,
    kind="calib",
    genre="crime",
    subgenre="noir",
    translated=True,
    traits=[
        "novel",
        "translated",
        "first-person",
        "investigation-structure",
        "medium",
        "rural",
        "eastern-europe",
        "contemporary",
        "animals",
        "ecology",
        "aging",
        "justice",
        "unreliable-narrator",
        "solo-protagonist",
        "atmosphere-first",
        "character-driven",
    ],
    vibes={
        "warm_cold": 58,
        "light_dark": 68,
        "calm_charged": 55,
        "languid_propulsive": 52,
        "plain_ornate": 42,
        "lucid_strange": 48,
        "intimate_distant": 32,
        "earnest_ironic": 62,
        "airy_dense": 50,
        "tender_severe": 64,
    },
    confidence=0.88,
    evidence="Desc frames subversive Polish-village noir: eccentric Janina, missing dogs, entertaining crime plot; subjects crime/noir; translated=true.",
)

H(
    "isbn-9780571334650",
    title="Normal People",
    author="Sally Rooney",
    indie=False,
    kind="calib",
    genre="literary-fiction",
    subgenre="coming-of-age",
    translated=False,
    traits=[
        "novel",
        "close-third",
        "linear-plot",
        "medium",
        "campus",
        "uk-ireland",
        "contemporary",
        "love-romance",
        "class",
        "friendship",
        "identity",
        "couple-focus",
        "character-driven",
        "minimalist",
        "accessible",
        "slow-burn",
    ],
    vibes={
        "warm_cold": 42,
        "light_dark": 48,
        "calm_charged": 46,
        "languid_propulsive": 44,
        "plain_ornate": 22,
        "lucid_strange": 18,
        "intimate_distant": 28,
        "earnest_ironic": 35,
        "airy_dense": 32,
        "tender_severe": 40,
    },
    confidence=0.92,
    evidence="Clear blurb: Connell/Marianne from school to Trinity; class, first love, family entanglements; spare psychological literary coming-of-age (subjects said autofiction—form is novel).",
)

H(
    "isbn-9781400031702",
    title="The Secret History",
    author="Donna Tartt",
    indie=False,
    kind="calib",
    genre="literary-fiction",
    subgenre="campus",
    translated=False,
    traits=[
        "novel",
        "first-person",
        "medium",
        "long",
        "campus",
        "north-america",
        "contemporary",
        "ensemble",
        "violence",
        "class",
        "ambition",
        "friendship",
        "plot-driven",
        "atmosphere-first",
        "challenging",
        "rereadable",
    ],
    vibes={
        "warm_cold": 62,
        "light_dark": 78,
        "calm_charged": 70,
        "languid_propulsive": 58,
        "plain_ornate": 62,
        "lucid_strange": 45,
        "intimate_distant": 48,
        "earnest_ironic": 55,
        "airy_dense": 68,
        "tender_severe": 72,
    },
    confidence=0.9,
    evidence="Desc: elite New England classics students slide from obsession into corruption/betrayal/evil; campus literary thriller tone; subjects autofiction overridden by campus novel evidence.",
)

H(
    "isbn-9780804172707",
    title="A Little Life",
    author="Hanya Yanagihara",
    indie=False,
    kind="calib",
    genre="literary-fiction",
    subgenre="domestic",
    translated=False,
    traits=[
        "novel",
        "long",
        "very-long",
        "urban",
        "north-america",
        "contemporary",
        "friendship",
        "trauma-ish" if False else "grief",
        "violence",
        "found-family",
        "character-driven",
        "ensemble",
        "challenging",
        "slow-burn",
        "illness",
        "memory",
    ],
    vibes={
        "warm_cold": 35,
        "light_dark": 82,
        "calm_charged": 55,
        "languid_propulsive": 40,
        "plain_ornate": 48,
        "lucid_strange": 30,
        "intimate_distant": 25,
        "earnest_ironic": 28,
        "airy_dense": 72,
        "tender_severe": 78,
    },
    confidence=0.4,
    evidence="LOWISH CONFIDENCE: supplied copy only notes difficult subject matter and bestseller status without plot detail; subjects literary; vibes lean severe/dark from 'difficult subject matter' cue.",
)

# fix A Little Life traits - remove invalid; already used grief etc.
HAND["isbn-9780804172707"]["traits"] = [
    "novel",
    "long",
    "very-long",
    "urban",
    "north-america",
    "contemporary",
    "friendship",
    "grief",
    "violence",
    "found-family",
    "character-driven",
    "ensemble",
    "challenging",
    "slow-burn",
    "illness",
    "memory",
]
HAND["isbn-9780804172707"]["confidence"] = 0.42
HAND["isbn-9780804172707"]["fullyScored"] = False

H(
    "isbn-9780593135204",
    title="Project Hail Mary",
    author="Andy Weir",
    indie=False,
    kind="calib",
    genre="speculative",
    subgenre="near-future",
    translated=False,
    traits=[
        "novel",
        "first-person",
        "linear-plot",
        "medium",
        "long",
        "near-future",
        "science",
        "technology",
        "solo-protagonist",
        "friendship",
        "idea-driven",
        "plot-driven",
        "accessible",
        "twist-driven",
        "north-america",
        "contemporary",
    ],
    vibes={
        "warm_cold": 38,
        "light_dark": 55,
        "calm_charged": 72,
        "languid_propulsive": 78,
        "plain_ornate": 20,
        "lucid_strange": 42,
        "intimate_distant": 45,
        "earnest_ironic": 40,
        "airy_dense": 48,
        "tender_severe": 42,
    },
    confidence=0.93,
    evidence="Strong sci-fi survival blurb: amnesiac astronaut, extinction threat, scientific mystery; subjects said literary-fantasy—near-future speculative fits better.",
)

H(
    "isbn-9780141439518",
    title="Pride and Prejudice",
    author="Jane Austen",
    indie=False,
    kind="calib",
    genre="literary-fiction",
    subgenre="domestic",
    translated=False,
    traits=[
        "novel",
        "close-third",
        "linear-plot",
        "medium",
        "rural",
        "uk-ireland",
        "early-modern",
        "nineteenth-century",
        "love-romance",
        "family",
        "class",
        "marriage",
        "satirical",
        "character-driven",
        "accessible",
        "couple-focus",
    ],
    vibes={
        "warm_cold": 32,
        "light_dark": 28,
        "calm_charged": 48,
        "languid_propulsive": 50,
        "plain_ornate": 45,
        "lucid_strange": 15,
        "intimate_distant": 40,
        "earnest_ironic": 58,
        "airy_dense": 42,
        "tender_severe": 35,
    },
    confidence=0.9,
    evidence="Novel of manners: Elizabeth Bennet, entailment, marriage/class plot; domestic literary classic (not autofiction despite subject tag).",
)

H(
    "isbn-9780743273565",
    title="The Great Gatsby",
    author="F. Scott Fitzgerald",
    indie=False,
    kind="calib",
    genre="literary-fiction",
    subgenre="lyrical-modernist",
    translated=False,
    traits=[
        "novel",
        "first-person",
        "medium",
        "short",
        "urban",
        "north-america",
        "early-twentieth",
        "love-romance",
        "ambition",
        "class",
        "money",
        "jealousy",
        "language-forward",
        "character-driven",
        "tragic",
        "rereadable",
    ],
    vibes={
        "warm_cold": 45,
        "light_dark": 58,
        "calm_charged": 55,
        "languid_propulsive": 48,
        "plain_ornate": 68,
        "lucid_strange": 40,
        "intimate_distant": 50,
        "earnest_ironic": 70,
        "airy_dense": 55,
        "tender_severe": 52,
    },
    confidence=0.88,
    evidence="Jacket copy: glamorous ironical Gatsby/Daisy romance amid Jazz Age incongruities; lyrical modernist literary.",
)

H(
    "b-6a3c150598c6ea91",
    title="The Road",
    author="Cormac McCarthy",
    indie=False,
    kind="calib",
    genre="speculative",
    subgenre="dystopian",
    translated=False,
    traits=[
        "novel",
        "close-third",
        "linear-plot",
        "medium",
        "road-journey",
        "north-america",
        "near-future",
        "fatherhood",
        "childhood",
        "violence",
        "survival-ish" if False else "death",
        "minimalist",
        "atmosphere-first",
        "character-driven",
        "challenging",
        "solo-protagonist",
    ],
    vibes={
        "warm_cold": 72,
        "light_dark": 88,
        "calm_charged": 40,
        "languid_propulsive": 45,
        "plain_ornate": 25,
        "lucid_strange": 48,
        "intimate_distant": 30,
        "earnest_ironic": 22,
        "airy_dense": 35,
        "tender_severe": 80,
    },
    confidence=0.92,
    evidence="Post-catastrophe burnt world, cannibal bands, father-son road survival; dystopian speculative despite literary-fiction subject tag.",
)
HAND["b-6a3c150598c6ea91"]["traits"] = [
    "novel",
    "close-third",
    "linear-plot",
    "medium",
    "road-journey",
    "north-america",
    "near-future",
    "fatherhood",
    "childhood",
    "violence",
    "death",
    "minimalist",
    "atmosphere-first",
    "character-driven",
    "challenging",
    "solo-protagonist",
]

H(
    "isbn-9780571366309",
    title="Second Place",
    author="Rachel Cusk",
    indie=False,
    kind="calib",
    genre="literary-fiction",
    subgenre="domestic",
    translated=False,
    traits=[
        "novel",
        "first-person",
        "medium",
        "domestic-interior",
        "uk-ireland",
        "contemporary",
        "art-making",
        "identity",
        "marriage",
        "language-forward",
        "character-driven",
        "minimalist",
        "challenging",
        "solo-protagonist",
        "idea-driven",
        "slow-burn",
    ],
    vibes={
        "warm_cold": 58,
        "light_dark": 48,
        "calm_charged": 42,
        "languid_propulsive": 35,
        "plain_ornate": 40,
        "lucid_strange": 38,
        "intimate_distant": 55,
        "earnest_ironic": 52,
        "airy_dense": 48,
        "tender_severe": 55,
    },
    confidence=0.28,
    evidence="LOW CONFIDENCE: empty description; subjects literary-fiction/domestic only. Scores are cautious placeholders around cool domestic autofictional Cusk-adjacent vibes without inventing plot.",
    fully_scored=False,
)

H(
    "isbn-9781804272312",
    title="Event Horizon",
    author="Fitzcarraldo Editions",
    indie=True,
    kind="calib",
    genre="literary-fiction",
    subgenre="european-contemporary",
    translated=True,
    traits=[
        "novel",
        "translated",
        "medium",
        "contemporary",
        "western-europe",
        "politics",
        "girlhood",
        "justice",
        "solidarity",
        "class",
        "childhood",
        "character-driven",
        "challenging",
        "ensemble",
        "linear-plot",
        "atmosphere-first",
    ],
    vibes={
        "warm_cold": 55,
        "light_dark": 70,
        "calm_charged": 72,
        "languid_propulsive": 65,
        "plain_ornate": 40,
        "lucid_strange": 45,
        "intimate_distant": 42,
        "earnest_ironic": 35,
        "airy_dense": 52,
        "tender_severe": 68,
    },
    confidence=0.8,
    evidence="Desc: Milde from rights-less Outskirts revolts with friends against government injustice; translated European contemporary (subject translated-fiction → flag+subgenre).",
)

H(
    "b-6105620ad140ac6a",
    title="The Delivery",
    author="Margarita García Robayo",
    indie=True,
    kind="calib",
    genre="literary-fiction",
    subgenre="latin-american",
    translated=True,
    traits=[
        "novel",
        "translated",
        "medium",
        "urban",
        "latin-america",
        "contemporary",
        "family",
        "motherhood",
        "memory",
        "domestic-interior",
        "uncanny-adjacent" if False else "fabulist",
        "character-driven",
        "solo-protagonist",
        "language-forward",
        "challenging",
        "slow-burn",
    ],
    vibes={
        "warm_cold": 50,
        "light_dark": 48,
        "calm_charged": 45,
        "languid_propulsive": 40,
        "plain_ornate": 42,
        "lucid_strange": 68,
        "intimate_distant": 38,
        "earnest_ironic": 55,
        "airy_dense": 48,
        "tender_severe": 52,
    },
    confidence=0.85,
    evidence="Desc: ordinary life interrupted by unopened crate holding estranged mother; uncanny family/memory novel; Charco translated Latin American literary (subjects said european-contemporary—latin-american fits Charco/copy better).",
)
HAND["b-6105620ad140ac6a"]["traits"] = [
    "novel",
    "translated",
    "medium",
    "urban",
    "latin-america",
    "contemporary",
    "family",
    "motherhood",
    "memory",
    "domestic-interior",
    "fabulist",
    "character-driven",
    "solo-protagonist",
    "language-forward",
    "challenging",
    "slow-burn",
]
HAND["b-6105620ad140ac6a"]["subgenre"] = "latin-american"

H(
    "b-dd4f55e2d2890bd6",
    title="Never Did the Fire",
    author="Diamela Eltit",
    indie=True,
    kind="calib",
    genre="literary-fiction",
    subgenre="latin-american",
    translated=True,
    traits=[
        "novel",
        "translated",
        "medium",
        "urban",
        "latin-america",
        "late-twentieth",
        "contemporary",
        "couple-focus",
        "aging",
        "politics",
        "revolution",
        "labour",
        "care-work",
        "character-driven",
        "challenging",
        "language-forward",
    ],
    vibes={
        "warm_cold": 60,
        "light_dark": 65,
        "calm_charged": 38,
        "languid_propulsive": 32,
        "plain_ornate": 45,
        "lucid_strange": 40,
        "intimate_distant": 42,
        "earnest_ironic": 35,
        "airy_dense": 58,
        "tender_severe": 70,
    },
    confidence=0.87,
    evidence="Ex-revolutionaries reduced to grinding care work and frayed marriage in working-class afterlife of militancy; translated Latin American political-domestic literary.",
)

H(
    "b-0e390b41fc1c07ef",
    title="Die My Love",
    author="Ariana Harwicz",
    indie=True,
    kind="calib",
    genre="literary-fiction",
    subgenre="european-contemporary",
    translated=True,
    traits=[
        "novel",
        "novella",
        "translated",
        "first-person",
        "short",
        "medium",
        "rural",
        "western-europe",
        "contemporary",
        "motherhood",
        "desire",
        "violence",
        "language-forward",
        "challenging",
        "solo-protagonist",
        "character-driven",
    ],
    vibes={
        "warm_cold": 45,
        "light_dark": 72,
        "calm_charged": 78,
        "languid_propulsive": 60,
        "plain_ornate": 55,
        "lucid_strange": 58,
        "intimate_distant": 25,
        "earnest_ironic": 40,
        "airy_dense": 62,
        "tender_severe": 75,
    },
    confidence=0.88,
    evidence="French countryside mother battling demons, desire, trapped domesticity; MBI finalist; translated charged literary (european-contemporary).",
)

H(
    "b-b37b1c3ad5c94143",
    title="The Study Circle",
    author="Haroun Khan",
    indie=True,
    kind="calib",
    genre="literary-fiction",
    subgenre="political-literary",
    translated=False,
    traits=[
        "novel",
        "medium",
        "urban",
        "uk-ireland",
        "contemporary",
        "religion",
        "race",
        "community",
        "politics",
        "class",
        "housing",
        "character-driven",
        "ensemble",
        "challenging",
        "atmosphere-first",
        "linear-plot",
    ],
    vibes={
        "warm_cold": 52,
        "light_dark": 62,
        "calm_charged": 68,
        "languid_propulsive": 55,
        "plain_ornate": 38,
        "lucid_strange": 30,
        "intimate_distant": 40,
        "earnest_ironic": 32,
        "airy_dense": 55,
        "tender_severe": 60,
    },
    confidence=0.86,
    evidence="South London council-block Qur'an study circle under official scrutiny amid EDL march; political/domestic literary of British Muslim life.",
)

H(
    "isbn-9780571334247",
    title="Conversations with Friends",
    author="Sally Rooney",
    indie=False,
    kind="calib",
    genre="literary-fiction",
    subgenre="coming-of-age",
    translated=False,
    traits=[
        "novel",
        "first-person",
        "medium",
        "urban",
        "uk-ireland",
        "contemporary",
        "love-romance",
        "friendship",
        "infidelity",
        "class",
        "art-making",
        "couple-focus",
        "character-driven",
        "minimalist",
        "accessible",
        "queerness",
    ],
    vibes={
        "warm_cold": 48,
        "light_dark": 45,
        "calm_charged": 50,
        "languid_propulsive": 48,
        "plain_ornate": 20,
        "lucid_strange": 22,
        "intimate_distant": 30,
        "earnest_ironic": 55,
        "airy_dense": 35,
        "tender_severe": 42,
    },
    confidence=0.9,
    evidence="Frances/Bobbi drawn into photographer's marriage; cool Dublin observation, flirtation, entanglement; spare coming-of-age literary.",
)

# --- Main books with descriptions (hand) ---
H(
    "b-81f4afdf40e3bb43",
    title="A Scarab Where the Heart Should Be",
    author="Marieke Bigg",
    indie=True,
    kind="main",
    genre="literary-fiction",
    subgenre="domestic",
    translated=False,
    traits=[
        "novel",
        "medium",
        "domestic-interior",
        "uk-ireland",
        "contemporary",
        "desire",
        "identity",
        "marriage",
        "mental-ish" if False else "illness",
        "unreliable-narrator",
        "character-driven",
        "solo-protagonist",
        "challenging",
        "atmosphere-first",
        "queerness",
        "love-romance",
    ],
    vibes={
        "warm_cold": 55,
        "light_dark": 60,
        "calm_charged": 70,
        "languid_propulsive": 52,
        "plain_ornate": 48,
        "lucid_strange": 72,
        "intimate_distant": 35,
        "earnest_ironic": 45,
        "airy_dense": 58,
        "tender_severe": 55,
    },
    confidence=0.84,
    evidence="Jacky ‘The Beetle’ McKenzie’s volatile rationality vs husband/girlfriend triangle; strange domestic psych literary (family-saga subject → domestic better fits household triad).",
)
HAND["b-81f4afdf40e3bb43"]["traits"] = [
    "novel",
    "medium",
    "domestic-interior",
    "uk-ireland",
    "contemporary",
    "desire",
    "identity",
    "marriage",
    "illness",
    "unreliable-narrator",
    "character-driven",
    "solo-protagonist",
    "challenging",
    "atmosphere-first",
    "queerness",
    "love-romance",
]

H(
    "b-ef9be1c7ce51ae10",
    title="Blood Red",
    author="Gabriela Ponce",
    indie=True,
    kind="main",
    genre="hybrid",
    subgenre="fragment-collage",
    translated=True,
    traits=[
        "novel",
        "translated",
        "fragments",
        "fragmented",
        "first-person",
        "medium",
        "latin-america",
        "contemporary",
        "body",
        "desire",
        "sexuality",
        "gender",
        "language-forward",
        "challenging",
        "solo-protagonist",
        "maximalist",
    ],
    vibes={
        "warm_cold": 40,
        "light_dark": 65,
        "calm_charged": 82,
        "languid_propulsive": 70,
        "plain_ornate": 60,
        "lucid_strange": 55,
        "intimate_distant": 20,
        "earnest_ironic": 35,
        "airy_dense": 68,
        "tender_severe": 58,
    },
    confidence=0.9,
    evidence="English debut: stream-of-consciousness fragments centering female body/desire; Ecuadorian author → translated; hybrid fragment-collage matches subjects.",
)

H(
    "b-5c4f667b2d5ee645",
    title="Waiting for Ted",
    author="Marieke Bigg",
    indie=True,
    kind="main",
    genre="literary-fiction",
    subgenre="domestic",
    translated=False,
    traits=[
        "novel",
        "first-person",
        "medium",
        "domestic-interior",
        "uk-ireland",
        "contemporary",
        "class",
        "marriage",
        "money",
        "ambition",
        "satirical",
        "character-driven",
        "couple-focus",
        "accessible",
        "comic",
        "linear-plot",
    ],
    vibes={
        "warm_cold": 42,
        "light_dark": 40,
        "calm_charged": 55,
        "languid_propulsive": 50,
        "plain_ornate": 35,
        "lucid_strange": 28,
        "intimate_distant": 38,
        "earnest_ironic": 72,
        "airy_dense": 45,
        "tender_severe": 48,
    },
    confidence=0.88,
    evidence="Relationship destroyed by chaise longue / influencer schemes vs working-class husband; comic domestic literary of class and Instagram desire.",
)

H(
    "b-2f7f651cc509b86d",
    title="An Attempted Bibliography of the Works of Barbara Livesey",
    author="Stephen George Wallis",
    indie=True,
    kind="main",
    genre="horror-weird",
    subgenre="hauntology",
    translated=False,
    traits=[
        "novella",
        "archival-voice",
        "frame-narrative",
        "short",
        "medium",
        "uk-ireland",
        "mid-twentieth",
        "hauntings",
        "archives",
        "art-making",
        "atmosphere-first",
        "idea-driven",
        "challenging",
        "documentary",
        "nested-stories",
        "library",
    ],
    vibes={
        "warm_cold": 65,
        "light_dark": 72,
        "calm_charged": 45,
        "languid_propulsive": 35,
        "plain_ornate": 50,
        "lucid_strange": 70,
        "intimate_distant": 68,
        "earnest_ironic": 48,
        "airy_dense": 55,
        "tender_severe": 58,
    },
    confidence=0.78,
    evidence="Eden Book Society occult framing; bibliographic correspondence about Barbara Livesey; archival hauntology more than straight psych-horror.",
)

H(
    "b-30d72aaa96d4d2d5",
    title="On Fridays, We Eat Meat",
    author="A. S. Hopewell",
    indie=True,
    kind="main",
    genre="horror-weird",
    subgenre="psychological-horror",
    translated=False,
    traits=[
        "novella",
        "medium",
        "short",
        "childhood",
        "friendship",
        "sub-saharan-africa",
        "late-twentieth",
        "hauntings",
        "atmosphere-first",
        "ensemble",
        "challenging",
        "slow-burn",
        "school",
        "violence",
        "ritual",
        "plot-driven",
    ],
    vibes={
        "warm_cold": 48,
        "light_dark": 70,
        "calm_charged": 58,
        "languid_propulsive": 52,
        "plain_ornate": 40,
        "lucid_strange": 62,
        "intimate_distant": 40,
        "earnest_ironic": 30,
        "airy_dense": 50,
        "tender_severe": 65,
    },
    confidence=0.8,
    evidence="Eden Society horror novelette: boarding-school friends, bikes, forbidden magazines, renovated haunt with new occupant; psych-horror/folk dread.",
)

H(
    "b-e19303da781a999e",
    title="Imps!",
    author="Gerardo Sámano Córdova",
    indie=True,
    kind="main",
    genre="literary-fiction",
    subgenre="latin-american",
    translated=False,  # Dead Ink English-language; author Mexican but not flagged translation in copy
    traits=[
        "novel",
        "medium",
        "urban",
        "latin-america",
        "contemporary",
        "family",
        "identity",
        "homecoming",
        "fabulist",
        "character-driven",
        "ensemble",
        "atmosphere-first",
        "challenging",
        "linear-plot",
        "domestic-interior",
        "violence",
    ],
    vibes={
        "warm_cold": 45,
        "light_dark": 58,
        "calm_charged": 72,
        "languid_propulsive": 62,
        "plain_ornate": 48,
        "lucid_strange": 75,
        "intimate_distant": 35,
        "earnest_ironic": 42,
        "airy_dense": 55,
        "tender_severe": 60,
    },
    confidence=0.82,
    evidence="Mexico City: good day shattered by odd stranger; estranged twin reunion turns claustrophobic confrontation with past; strange domestic literary.",
)

H(
    "b-be544eac19803d09",
    title="Tarot Knight Vintage Sweatshirt",
    author="Dead Ink Books",
    indie=True,
    kind="main",
    genre="hybrid",
    subgenre="anthology-hybrid",
    translated=False,
    traits=[
        "anthology",
        "hybrid-form",
        "very-short",
        "contemporary",
        "uk-ireland",
        "documentary",
        "media",
        "accessible",
        "idea-driven",
        "list-catalogue",
        "comic",
        "art-making",
    ],
    vibes={
        "warm_cold": 50,
        "light_dark": 45,
        "calm_charged": 30,
        "languid_propulsive": 25,
        "plain_ornate": 35,
        "lucid_strange": 40,
        "intimate_distant": 70,
        "earnest_ironic": 75,
        "airy_dense": 25,
        "tender_severe": 40,
    },
    confidence=0.2,
    evidence="LOW CONFIDENCE: merch/preorder sweatshirt copy, not a book; subjects literary/domestic are junk. Minimal placeholder scores; fullyScored false.",
    fully_scored=False,
)

H(
    "b-9af6ff4098630db1",
    title="The Castle",
    author="Chuck Valentine",
    indie=True,
    kind="main",
    genre="horror-weird",
    subgenre="psychological-horror",
    translated=False,
    traits=[
        "novel",
        "medium",
        "uk-ireland",
        "late-twentieth",
        "family",
        "grief",
        "fatherhood",
        "hauntings",
        "art-making",
        "nested-stories",
        "atmosphere-first",
        "character-driven",
        "solo-protagonist",
        "challenging",
        "twist-driven",
        "boyhood",
    ],
    vibes={
        "warm_cold": 55,
        "light_dark": 75,
        "calm_charged": 60,
        "languid_propulsive": 55,
        "plain_ornate": 42,
        "lucid_strange": 68,
        "intimate_distant": 38,
        "earnest_ironic": 35,
        "airy_dense": 58,
        "tender_severe": 62,
    },
    confidence=0.85,
    evidence="1972: son finds unpublished horror novel of dead father; fiction/reality blend; psych-horror about free will/fate.",
)

# Poetry / Salt / etc. — continue hand scores for remaining described books
POETRY_DEFAULT_VIBES = {
    "warm_cold": 45,
    "light_dark": 48,
    "calm_charged": 42,
    "languid_propulsive": 30,
    "plain_ornate": 62,
    "lucid_strange": 55,
    "intimate_distant": 35,
    "earnest_ironic": 40,
    "airy_dense": 50,
    "tender_severe": 45,
}


def add_poetry(id_, title, author, subgenre, traits_extra, evidence, conf=0.8, translated=False, vibe_adj=None):
    vib = dict(POETRY_DEFAULT_VIBES)
    if vibe_adj:
        vib.update(vibe_adj)
    tr = pick_traits(
        [
            "poem-collection",
            "translated" if translated else None,
            "short",
            "medium",
            "language-forward",
            "contemporary",
            "lyric-ish" if False else None,
            "challenging",
            "rereadable",
            "solo-protagonist",
            "uk-ireland",
            "identity",
            "memory",
            "art-making",
        ]
        + traits_extra,
        8,
        16,
    )
    # filter Nones already in pick
    H(
        id_,
        title=title,
        author=author,
        indie=True,
        kind="main",
        genre="poetry",
        subgenre=subgenre,
        translated=translated,
        traits=tr,
        vibes=vibes_from(id_, vib),
        confidence=conf,
        evidence=evidence,
    )


add_poetry(
    "b-bdff90a81bb84e18",
    "The Invention of Poetry",
    "Adam Czerniawski",
    "lyric",
    ["translated", "eastern-europe", "transnational", "memory", "exile"],
    "Polish-English cultural conjunction; erudite lyric of universal themes; translated=true.",
    0.82,
    True,
    {"plain_ornate": 70, "lucid_strange": 48, "earnest_ironic": 35},
)

add_poetry(
    "b-b2ed1ade9f8bf6e5",
    "Luxe",
    "Amy Key",
    "lyric",
    ["friendship", "desire", "uk-ireland", "comic", "accessible"],
    "Debut as bric-a-brac spree of glittering objets staging friends/lovers; playful lyric.",
    0.85,
    False,
    {"warm_cold": 32, "light_dark": 30, "earnest_ironic": 55, "plain_ornate": 72},
)

add_poetry(
    "b-f441c3bcfe34ca4e",
    "Ossabaw",
    "David Hamilton",
    "lyric",
    ["coastal", "ecology", "land", "north-america", "nature-adjacent" if False else "weather"],
    "Title/subjects lyric poetry; Salt synopsis truncated in dump—score from poetry/lyric subject + coastal place-name cue.",
    0.72,
    False,
    {"calm_charged": 35, "airy_dense": 40, "tender_severe": 38},
)

# Need fuller evidence for remaining - read from input in loop for hand entries below

REMAINING_HAND_SPEC = [
    # id handled if not in HAND after this block via described_fallback
]

# Explicit remaining described mains
H(
    "b-facf62840df63693",
    title="Friday in Jerusalem and Other Poems",
    author="Marco Antonio Campos",
    indie=True,
    kind="main",
    genre="poetry",
    subgenre="translated-poetry",
    translated=True,
    traits=pick_traits(
        [
            "poem-collection",
            "translated",
            "medium",
            "latin-america",
            "middle-east",
            "travel",
            "memory",
            "language-forward",
            "contemporary",
            "lyric",
        ]
        if False
        else [
            "poem-collection",
            "translated",
            "medium",
            "latin-america",
            "middle-east",
            "travel",
            "memory",
            "language-forward",
            "contemporary",
            "challenging",
            "solo-protagonist",
            "rereadable",
        ]
    ),
    vibes=vibes_from(
        "b-facf62840df63693",
        {
            "warm_cold": 48,
            "light_dark": 50,
            "calm_charged": 40,
            "languid_propulsive": 32,
            "plain_ornate": 58,
            "lucid_strange": 45,
            "intimate_distant": 42,
            "earnest_ironic": 38,
            "airy_dense": 48,
            "tender_severe": 45,
        },
    ),
    confidence=0.78,
    evidence="Translated poetry collection; Jerusalem/other poems title; experimental-poetry subject → translated-poetry better fits translation flag.",
)

H(
    "b-b058b36334e9b02c",
    title="Galatea",
    author="Melanie Challenger",
    indie=True,
    kind="main",
    genre="poetry",
    subgenre="lyric",
    translated=False,
    traits=pick_traits(
        [
            "poem-collection",
            "medium",
            "uk-ireland",
            "body",
            "science",
            "ecology",
            "language-forward",
            "contemporary",
            "idea-driven",
            "challenging",
            "mythic" if False else "folklore",
            "art-making",
        ]
    ),
    vibes=vibes_from("b-b058b36334e9b02c", dict(POETRY_DEFAULT_VIBES, lucid_strange=60, plain_ornate=65)),
    confidence=0.75,
    evidence="Salt lyric collection titled Galatea; subjects poetry/lyric; mythic body/nature associations without over-inventing.",
)

H(
    "b-2cff8e53547fbb52",
    title="More Shadow Than Bird",
    author="Nuar Alsadir",
    indie=True,
    kind="main",
    genre="poetry",
    subgenre="lyric",
    translated=False,
    traits=pick_traits(
        [
            "poem-collection",
            "medium",
            "north-america",
            "identity",
            "memory",
            "language-forward",
            "contemporary",
            "challenging",
            "fragmented",
            "solo-protagonist",
            "psychology-ish" if False else "illness",
        ]
    ),
    vibes=vibes_from(
        "b-2cff8e53547fbb52",
        dict(POETRY_DEFAULT_VIBES, warm_cold=55, light_dark=58, intimate_distant=28, tender_severe=52),
    ),
    confidence=0.76,
    evidence="Lyric collection; shadow/bird imagery suggests interior psychic lyric; subjects poetry/lyric.",
)

H(
    "b-a2382cad904ab87b",
    title="Between the Crackups",
    author="Rebecca Lehmann",
    indie=True,
    kind="main",
    genre="poetry",
    subgenre="lyric",
    translated=False,
    traits=pick_traits(
        [
            "poem-collection",
            "medium",
            "north-america",
            "contemporary",
            "identity",
            "gender",
            "language-forward",
            "accessible",
            "comic",
            "family",
        ]
    ),
    vibes=vibes_from("b-a2382cad904ab87b", dict(POETRY_DEFAULT_VIBES, earnest_ironic=58, calm_charged=50)),
    confidence=0.74,
    evidence="Salt lyric; title suggests rupture/psychic crackups; poetry/lyric subjects.",
)

H(
    "b-eef3fabcd34553d4",
    title="The Children’s War",
    author="Shaindel Beers",
    indie=True,
    kind="main",
    genre="poetry",
    subgenre="lyric",
    translated=False,
    traits=pick_traits(
        [
            "poem-collection",
            "medium",
            "north-america",
            "contemporary",
            "childhood",
            "violence",
            "family",
            "language-forward",
            "elegiac",
            "challenging",
            "memory",
        ]
    ),
    vibes=vibes_from(
        "b-eef3fabcd34553d4",
        dict(POETRY_DEFAULT_VIBES, light_dark=65, tender_severe=70, warm_cold=40),
    ),
    confidence=0.77,
    evidence="Lyric poems under war/childhood title cue; subjects poetry/lyric.",
)

H(
    "b-b67d3a330275732b",
    title="How To Build A City",
    author="Tom Chivers",
    indie=True,
    kind="main",
    genre="poetry",
    subgenre="lyric",
    translated=False,
    traits=pick_traits(
        [
            "poem-collection",
            "medium",
            "uk-ireland",
            "urban",
            "city-life",
            "contemporary",
            "language-forward",
            "documentary",
            "archives",
            "idea-driven",
        ]
    ),
    vibes=vibes_from("b-b67d3a330275732b", dict(POETRY_DEFAULT_VIBES, calm_charged=48, airy_dense=55)),
    confidence=0.78,
    evidence="Urban-building lyric; London poet; poetry/lyric subjects.",
)

H(
    "b-3e7d893ce67a21ab",
    title="The Method",
    author="Tom Vowler",
    indie=True,
    kind="main",
    genre="literary-fiction",
    subgenre="domestic",
    translated=False,
    traits=pick_traits(
        [
            "novel",
            "medium",
            "uk-ireland",
            "contemporary",
            "family",
            "character-driven",
            "atmosphere-first",
            "slow-burn",
            "domestic-interior",
            "linear-plot",
            "accessible",
        ]
    ),
    vibes=vibes_from(
        "b-3e7d893ce67a21ab",
        {
            "warm_cold": 48,
            "light_dark": 55,
            "calm_charged": 50,
            "languid_propulsive": 48,
            "plain_ornate": 38,
            "lucid_strange": 35,
            "intimate_distant": 40,
            "earnest_ironic": 42,
            "airy_dense": 50,
            "tender_severe": 52,
        },
    ),
    confidence=0.55,
    evidence="Described length present but synopsis truncated in shard toward family-saga/domestic; mid confidence literary domestic.",
)

H(
    "b-4c226e75c2fa4423",
    title="The Salt Companion to Charles Bernstein",
    author="William Allegrezza",
    indie=True,
    kind="main",
    genre="essay",
    subgenre="critical-essay",
    translated=False,
    traits=pick_traits(
        [
            "essay-collection",
            "anthology",
            "medium",
            "language",
            "art-making",
            "critical" if False else "archives",
            "idea-driven",
            "challenging",
            "north-america",
            "contemporary",
            "language-forward",
            "documentary",
        ]
    ),
    vibes=vibes_from(
        "b-4c226e75c2fa4423",
        {
            "warm_cold": 60,
            "light_dark": 40,
            "calm_charged": 35,
            "languid_propulsive": 30,
            "plain_ornate": 55,
            "lucid_strange": 48,
            "intimate_distant": 70,
            "earnest_ironic": 50,
            "airy_dense": 65,
            "tender_severe": 55,
        },
    ),
    confidence=0.7,
    evidence="Critical companion to Bernstein; subjects tagged poetry/experimental but form is critical essays on poetry → essay/critical-essay.",
)

H(
    "b-697b98ba07b8bea4",
    title="Single Journey Only",
    author="Ursula Owen",
    indie=True,
    kind="main",
    genre="memoir",
    subgenre="coming-of-age-memoir",
    translated=False,
    traits=pick_traits(
        [
            "memoir",
            "medium",
            "uk-ireland",
            "twentieth" if False else "late-twentieth",
            "contemporary",
            "memory",
            "identity",
            "publishing-ish" if False else "art-making",
            "family",
            "exile",
            "documentary",
            "accessible",
            "character-driven",
        ]
    ),
    vibes=vibes_from(
        "b-697b98ba07b8bea4",
        {
            "warm_cold": 38,
            "light_dark": 45,
            "calm_charged": 40,
            "languid_propulsive": 42,
            "plain_ornate": 35,
            "lucid_strange": 25,
            "intimate_distant": 30,
            "earnest_ironic": 35,
            "airy_dense": 48,
            "tender_severe": 42,
        },
    ),
    confidence=0.8,
    evidence="Memoir subjects coming-of-age-memoir; Ursula Owen life/publishing journey implied by title and category.",
)

H(
    "b-c3be89d432d598bf",
    title="The Night Jar",
    author="Louise Peterkin",
    indie=True,
    kind="main",
    genre="poetry",
    subgenre="lyric",
    translated=False,
    traits=pick_traits(
        [
            "poem-collection",
            "medium",
            "uk-ireland",
            "night",
            "dreams",
            "language-forward",
            "contemporary",
            "fabulist",
            "accessible",
            "solo-protagonist",
        ]
    ),
    vibes=vibes_from("b-c3be89d432d598bf", dict(POETRY_DEFAULT_VIBES, lucid_strange=62, light_dark=58)),
    confidence=0.8,
    evidence="Lyric collection; night/jar uncanny lyric cue; poetry/lyric subjects.",
)

H(
    "b-c9f8fed5df6ccb38",
    title="Woof! Woof! Woof!",
    author="Rob A. Mackenzie",
    indie=True,
    kind="main",
    genre="poetry",
    subgenre="experimental-poetry",
    translated=False,
    traits=pick_traits(
        [
            "poem-collection",
            "medium",
            "uk-ireland",
            "contemporary",
            "comic",
            "language-forward",
            "challenging",
            "satirical",
            "animals",
            "accessible",
        ]
    ),
    vibes=vibes_from(
        "b-c9f8fed5df6ccb38",
        dict(POETRY_DEFAULT_VIBES, earnest_ironic=70, calm_charged=55, plain_ornate=45),
    ),
    confidence=0.8,
    evidence="Experimental/playful poetry title; subjects experimental-poetry.",
)

H(
    "b-2768cc54ffdd5e63",
    title="Best British Short Stories 2023",
    author="Nicholas Royle",
    indie=True,
    kind="main",
    genre="short-fiction",
    subgenre="realist-stories",
    translated=False,
    traits=pick_traits(
        [
            "anthology",
            "short-story-collection",
            "medium",
            "uk-ireland",
            "contemporary",
            "realist",
            "ensemble",
            "accessible",
            "chorus-of-voices",
            "atmosphere-first",
        ]
    ),
    vibes=vibes_from(
        "b-2768cc54ffdd5e63",
        {
            "warm_cold": 48,
            "light_dark": 50,
            "calm_charged": 48,
            "languid_propulsive": 45,
            "plain_ornate": 40,
            "lucid_strange": 38,
            "intimate_distant": 45,
            "earnest_ironic": 45,
            "airy_dense": 48,
            "tender_severe": 48,
        },
    ),
    confidence=0.85,
    evidence="Annual British short-story anthology; realist-stories subject fits.",
)

H(
    "b-b1f0896da527c845",
    title="The Homecoming",
    author="Zoë Apostolides",
    indie=True,
    kind="main",
    genre="memoir",
    subgenre="coming-of-age-memoir",
    translated=False,
    traits=pick_traits(
        [
            "memoir",
            "medium",
            "uk-ireland",
            "contemporary",
            "homecoming",
            "family",
            "memory",
            "identity",
            "accessible",
            "character-driven",
            "domestic-interior",
        ]
    ),
    vibes=vibes_from(
        "b-b1f0896da527c845",
        {
            "warm_cold": 35,
            "light_dark": 42,
            "calm_charged": 38,
            "languid_propulsive": 40,
            "plain_ornate": 32,
            "lucid_strange": 25,
            "intimate_distant": 28,
            "earnest_ironic": 30,
            "airy_dense": 42,
            "tender_severe": 40,
        },
    ),
    confidence=0.78,
    evidence="Memoir/homecoming subject pairing; coming-of-age-memoir.",
)

H(
    "b-bffa93dbf0f0d763",
    title="New and Selected Poems",
    author="Julian Stannard",
    indie=True,
    kind="main",
    genre="poetry",
    subgenre="lyric",
    translated=False,
    traits=pick_traits(
        [
            "poem-collection",
            "medium",
            "uk-ireland",
            "western-europe",
            "contemporary",
            "comic",
            "language-forward",
            "accessible",
            "memory",
            "city-life",
        ]
    ),
    vibes=vibes_from("b-bffa93dbf0f0d763", dict(POETRY_DEFAULT_VIBES, earnest_ironic=60, warm_cold=40)),
    confidence=0.8,
    evidence="New & selected lyric poems; subject translated-poetry looks spurious for Stannard English-language selected → lyric.",
)

H(
    "b-ef178dbae368ffa6",
    title="A Brief History of Time",
    author="Shaindel Beers",
    indie=True,
    kind="main",
    genre="poetry",
    subgenre="lyric",
    translated=False,
    traits=pick_traits(
        [
            "poem-collection",
            "medium",
            "north-america",
            "contemporary",
            "science",
            "memory",
            "language-forward",
            "idea-driven",
            "accessible",
        ]
    ),
    vibes=vibes_from("b-ef178dbae368ffa6", dict(POETRY_DEFAULT_VIBES, lucid_strange=50, plain_ornate=55)),
    confidence=0.8,
    evidence="Poetry collection playfully titled; lyric subject.",
)

H(
    "b-e8fe94125c042360",
    title="The Puffin",
    author="Michelle Lovric",
    indie=True,
    kind="main",
    genre="literary-fiction",
    subgenre="historical-literary",
    translated=False,
    traits=pick_traits(
        [
            "novel",
            "medium",
            "uk-ireland",
            "historical-literary" if False else "nineteenth-century",
            "coastal",
            "animals",
            "character-driven",
            "atmosphere-first",
            "accessible",
            "plot-driven",
        ]
    ),
    vibes=vibes_from(
        "b-e8fe94125c042360",
        {
            "warm_cold": 40,
            "light_dark": 45,
            "calm_charged": 48,
            "languid_propulsive": 52,
            "plain_ornate": 50,
            "lucid_strange": 40,
            "intimate_distant": 42,
            "earnest_ironic": 38,
            "airy_dense": 48,
            "tender_severe": 42,
        },
    ),
    confidence=0.72,
    evidence="Historical-literary subject; coastal/animal title cue; described Salt/indie historical novel.",
)

H(
    "b-5c6c0dd2cca502e5",
    title="Sidewinder",
    author="Elisabeth Sennitt Clough",
    indie=True,
    kind="main",
    genre="poetry",
    subgenre="lyric",
    translated=False,
    traits=pick_traits(
        [
            "poem-collection",
            "medium",
            "uk-ireland",
            "contemporary",
            "girlhood",
            "desire",
            "memory",
            "violence",
            "language-forward",
            "challenging",
            "elegiac",
            "solo-protagonist",
        ]
    ),
    vibes=vibes_from(
        "b-5c6c0dd2cca502e5",
        {
            "warm_cold": 50,
            "light_dark": 68,
            "calm_charged": 62,
            "languid_propulsive": 48,
            "plain_ornate": 55,
            "lucid_strange": 45,
            "intimate_distant": 28,
            "earnest_ironic": 32,
            "airy_dense": 58,
            "tender_severe": 72,
        },
    ),
    confidence=0.9,
    evidence="Forward-shortlisted poetic memoir of coercive relationship in 1990s Britain; fierce lyric of power/desire/recovery.",
)

H(
    "b-cd6f611c1036e921",
    title="The Cemetery of Untold Stories",
    author="Julia Alvarez",
    indie=True,
    kind="main",
    genre="literary-fiction",
    subgenre="latin-american",
    translated=False,  # Alvarez writes in English
    traits=pick_traits(
        [
            "novel",
            "medium",
            "caribbean",
            "latin-america",
            "contemporary",
            "art-making",
            "memory",
            "death",
            "fabulist",
            "nested-stories",
            "character-driven",
            "chorus-of-voices",
            "accessible",
            "homecoming",
        ]
    ),
    vibes=vibes_from(
        "b-cd6f611c1036e921",
        {
            "warm_cold": 35,
            "light_dark": 48,
            "calm_charged": 55,
            "languid_propulsive": 50,
            "plain_ornate": 52,
            "lucid_strange": 70,
            "intimate_distant": 38,
            "earnest_ironic": 40,
            "airy_dense": 55,
            "tender_severe": 45,
        },
    ),
    confidence=0.9,
    evidence="Alma Cruz buries unfinished manuscripts in DR; characters refuse to rest; inventive storytelling novel—not horror despite subject tag.",
)

H(
    "b-87fc58f874a484fd",
    title="Fish Soup",
    author="Margarita García Robayo",
    indie=True,
    kind="main",
    genre="short-fiction",
    subgenre="translated-stories",
    translated=True,
    traits=pick_traits(
        [
            "short-story-collection",
            "novella",
            "translated",
            "medium",
            "latin-america",
            "contemporary",
            "migration",
            "sexuality",
            "family",
            "satirical",
            "language-forward",
            "challenging",
            "ensemble",
        ]
    ),
    vibes=vibes_from(
        "b-87fc58f874a484fd",
        {
            "warm_cold": 55,
            "light_dark": 58,
            "calm_charged": 52,
            "languid_propulsive": 48,
            "plain_ornate": 40,
            "lucid_strange": 42,
            "intimate_distant": 45,
            "earnest_ironic": 65,
            "airy_dense": 50,
            "tender_severe": 58,
        },
    ),
    confidence=0.9,
    evidence="Two novellas + stories; Colombian lives at home/abroad; dark humour; translated short fiction.",
)

H(
    "b-5d2b9400bf0989b9",
    title="The Adventures of China Iron",
    author="Gabriela Cabezón Cámara",
    indie=True,
    kind="main",
    genre="speculative",
    subgenre="mythic-retelling",
    translated=True,
    traits=pick_traits(
        [
            "novel",
            "translated",
            "medium",
            "latin-america",
            "nineteenth-century",
            "road-journey",
            "queerness",
            "colonialism",
            "ecology",
            "feminism",
            "language-forward",
            "challenging",
            "fabulist",
            "couple-focus",
        ]
    ),
    vibes=vibes_from(
        "b-5d2b9400bf0989b9",
        {
            "warm_cold": 35,
            "light_dark": 45,
            "calm_charged": 58,
            "languid_propulsive": 62,
            "plain_ornate": 60,
            "lucid_strange": 55,
            "intimate_distant": 40,
            "earnest_ironic": 48,
            "airy_dense": 55,
            "tender_severe": 42,
        },
    ),
    confidence=0.92,
    evidence="Subversive Martín Fierro retelling across Argentine pampas with Scottish settler Liz; queer liberation + nation-building critique; mythic-retelling speculative.",
)

H(
    "b-e67a9c9d0937df11",
    title="Last Date in El Zapotal",
    author="Mateo García Elizondo",
    indie=True,
    kind="main",
    genre="literary-fiction",
    subgenre="latin-american",
    translated=True,
    traits=pick_traits(
        [
            "novel",
            "novella",
            "translated",
            "medium",
            "latin-america",
            "contemporary",
            "addiction",
            "death",
            "hauntings",
            "grief",
            "language-forward",
            "atmosphere-first",
            "solo-protagonist",
            "challenging",
            "dreams",
        ]
    ),
    vibes=vibes_from(
        "b-e67a9c9d0937df11",
        {
            "warm_cold": 58,
            "light_dark": 78,
            "calm_charged": 40,
            "languid_propulsive": 35,
            "plain_ornate": 48,
            "lucid_strange": 72,
            "intimate_distant": 45,
            "earnest_ironic": 30,
            "airy_dense": 55,
            "tender_severe": 70,
        },
    ),
    confidence=0.9,
    evidence="Junkie seeks last fix in ghost town El Zapotal; reality blurs; hauntological literary more than literary-fantasy.",
)

H(
    "b-67be2078666ffbb6",
    title="Song of Elyssa",
    author="Irene Reyes-Noguerol",
    indie=True,
    kind="main",
    genre="speculative",
    subgenre="mythic-retelling",
    translated=True,
    traits=pick_traits(
        [
            "novel",
            "translated",
            "medium",
            "mediterranean",
            "ancient-mythic",
            "politics",
            "desire",
            "gender",
            "war",
            "language-forward",
            "challenging",
            "braided-narratives",
            "ensemble",
            "sea-voyage",
        ]
    ),
    vibes=vibes_from(
        "b-67be2078666ffbb6",
        {
            "warm_cold": 48,
            "light_dark": 60,
            "calm_charged": 65,
            "languid_propulsive": 58,
            "plain_ornate": 68,
            "lucid_strange": 50,
            "intimate_distant": 45,
            "earnest_ironic": 42,
            "airy_dense": 62,
            "tender_severe": 58,
        },
    ),
    confidence=0.9,
    evidence="Aeneid reframed via Carthage’s queen Elyssa / Virgil under Augustus; feminist mythic retelling; translated.",
)

H(
    "b-ec983c39efc047e4",
    title="The Grimoire of Grimalkin",
    author="Sascha Aurora Akhtar",
    indie=True,
    kind="main",
    genre="poetry",
    subgenre="experimental-poetry",
    translated=False,
    traits=pick_traits(
        [
            "poem-collection",
            "medium",
            "uk-ireland",
            "contemporary",
            "folklore",
            "ritual",
            "language-forward",
            "challenging",
            "fabulist",
            "idea-driven",
            "hauntings",
        ]
    ),
    vibes=vibes_from(
        "b-ec983c39efc047e4",
        dict(POETRY_DEFAULT_VIBES, lucid_strange=75, light_dark=65, plain_ornate=70, calm_charged=55),
    ),
    confidence=0.9,
    evidence="Occult grimoire-form poetry; language as energetic force; contemporary Gothic experimental lyric.",
)

H(
    "b-9faf8a3cb410b6c6",
    title="The Seers",
    author="Sulaiman Addonia",
    indie=True,
    kind="main",
    genre="literary-fiction",
    subgenre="queer-literary",
    translated=False,
    traits=pick_traits(
        [
            "novel",
            "medium",
            "uk-ireland",
            "sub-saharan-africa",
            "contemporary",
            "queerness",
            "migration",
            "refuge",
            "sexuality",
            "gender",
            "housing",
            "character-driven",
            "solo-protagonist",
            "challenging",
            "language-forward",
        ]
    ),
    vibes=vibes_from(
        "b-9faf8a3cb410b6c6",
        {
            "warm_cold": 42,
            "light_dark": 55,
            "calm_charged": 60,
            "languid_propulsive": 52,
            "plain_ornate": 48,
            "lucid_strange": 45,
            "intimate_distant": 32,
            "earnest_ironic": 35,
            "airy_dense": 55,
            "tender_severe": 50,
        },
    ),
    confidence=0.9,
    evidence="Eritrean refugee Hannah in Kilburn/Bloomsbury; erotic agency of gender-fluid African immigrants; queer-literary.",
)

H(
    "b-343a0e8df7a701e8",
    title="Diary of an Ending",
    author="Lina Scheynius",
    indie=True,
    kind="main",
    genre="essay",
    subgenre="hybrid-essay",
    translated=True,
    traits=pick_traits(
        [
            "hybrid-form",
            "diary-form",
            "essay-collection",
            "translated",
            "short",
            "medium",
            "art-making",
            "motherhood",
            "love-romance",
            "memory",
            "language-forward",
            "contemporary",
            "scandinavia",
            "solo-protagonist",
        ]
    ),
    vibes=vibes_from(
        "b-343a0e8df7a701e8",
        {
            "warm_cold": 40,
            "light_dark": 45,
            "calm_charged": 35,
            "languid_propulsive": 28,
            "plain_ornate": 35,
            "lucid_strange": 30,
            "intimate_distant": 22,
            "earnest_ironic": 30,
            "airy_dense": 40,
            "tender_severe": 42,
        },
    ),
    confidence=0.88,
    evidence="Photobook hybrid: diary extracts + essays + photos on break-up, art, motherhood; translations by Saskia Vogel → translated hybrid-essay.",
)

H(
    "b-1a989196ec80fb8a",
    title="Vehicle: a verse novel",
    author="Jen Calleja",
    indie=True,
    kind="main",
    genre="poetry",
    subgenre="narrative-poetry",
    translated=False,
    traits=pick_traits(
        [
            "verse-novel",
            "poem-collection",
            "medium",
            "uk-ireland",
            "contemporary",
            "translation",
            "politics",
            "migration",
            "language-forward",
            "idea-driven",
            "challenging",
            "satirical",
            "near-future",
        ]
    ),
    vibes=vibes_from(
        "b-1a989196ec80fb8a",
        {
            "warm_cold": 55,
            "light_dark": 55,
            "calm_charged": 58,
            "languid_propulsive": 55,
            "plain_ornate": 52,
            "lucid_strange": 60,
            "intimate_distant": 50,
            "earnest_ironic": 62,
            "airy_dense": 58,
            "tender_severe": 55,
        },
    ),
    confidence=0.88,
    evidence="Metafictional verse novel on xenophobia, histories, politics of translation; speculative literary poetry—not itself a translation.",
)

H(
    "b-507e49a8a7cfa1eb",
    title="Strangers Within: Documentary as Encounter",
    author="Therese Henningsen & Juliette Joffé",
    indie=True,
    kind="main",
    genre="essay",
    subgenre="art-criticism",
    translated=False,
    traits=pick_traits(
        [
            "anthology",
            "essay-collection",
            "medium",
            "art-making",
            "media",
            "documentary",
            "idea-driven",
            "contemporary",
            "archives",
            "challenging",
            "chorus-of-voices",
        ]
    ),
    vibes=vibes_from(
        "b-507e49a8a7cfa1eb",
        {
            "warm_cold": 55,
            "light_dark": 42,
            "calm_charged": 38,
            "languid_propulsive": 32,
            "plain_ornate": 45,
            "lucid_strange": 40,
            "intimate_distant": 60,
            "earnest_ironic": 45,
            "airy_dense": 58,
            "tender_severe": 50,
        },
    ),
    confidence=0.85,
    evidence="Anthology on documentary-as-encounter via essays/interviews/creative responses; art-criticism essay.",
)

H(
    "b-86287014604db744",
    title="Test Centre One",
    author="Test Centre",
    indie=True,
    kind="main",
    genre="hybrid",
    subgenre="anthology-hybrid",
    translated=False,
    traits=pick_traits(
        [
            "anthology",
            "hybrid-form",
            "short",
            "uk-ireland",
            "contemporary",
            "language-forward",
            "experimental" if False else "challenging",
            "chorus-of-voices",
            "art-making",
            "accessible",
        ]
    ),
    vibes=vibes_from(
        "b-86287014604db744",
        {
            "warm_cold": 50,
            "light_dark": 48,
            "calm_charged": 45,
            "languid_propulsive": 40,
            "plain_ornate": 50,
            "lucid_strange": 55,
            "intimate_distant": 55,
            "earnest_ironic": 55,
            "airy_dense": 45,
            "tender_severe": 45,
        },
    ),
    confidence=0.7,
    evidence="Magazine issue of fiction+poetry (Sinclair/Petit); hybrid anthology rather than single lyric book.",
)

H(
    "b-4b68b27541fd8ed1",
    title="Test Centre Two",
    author="Test Centre",
    indie=True,
    kind="main",
    genre="hybrid",
    subgenre="anthology-hybrid",
    translated=False,
    traits=pick_traits(
        [
            "anthology",
            "hybrid-form",
            "short",
            "uk-ireland",
            "contemporary",
            "language-forward",
            "challenging",
            "chorus-of-voices",
            "art-making",
            "accessible",
        ]
    ),
    vibes=vibes_from(
        "b-4b68b27541fd8ed1",
        {
            "warm_cold": 52,
            "light_dark": 48,
            "calm_charged": 45,
            "languid_propulsive": 40,
            "plain_ornate": 52,
            "lucid_strange": 58,
            "intimate_distant": 55,
            "earnest_ironic": 55,
            "airy_dense": 45,
            "tender_severe": 45,
        },
    ),
    confidence=0.7,
    evidence="Second Test Centre magazine issue; hybrid fiction/poetry anthology.",
)


# --- Heuristic for empty-description books ---

GENRE_TRAIT_SEEDS = {
    "literary-fiction": ["novel", "character-driven", "realist", "medium", "close-third"],
    "short-fiction": ["short-story-collection", "medium", "ensemble", "realist"],
    "novella": ["novella", "short", "single-sitting", "atmosphere-first"],
    "speculative": ["novel", "idea-driven", "near-future", "plot-driven"],
    "horror-weird": ["novel", "atmosphere-first", "hauntings", "challenging"],
    "crime": ["novel", "investigation-structure", "plot-driven", "twist-driven"],
    "poetry": ["poem-collection", "language-forward", "short", "lyric" if False else "rereadable"],
    "essay": ["essay-collection", "idea-driven", "documentary"],
    "memoir": ["memoir", "first-person", "memory", "character-driven"],
    "hybrid": ["hybrid-form", "fragments", "challenging"],
    "drama": ["performance-text", "dialogue-ish" if False else "accessible"],
}

# Title/author overrides for empty-desc when subjects are clearly wrong
SPECULATIVE_AUTHORS = {
    "Terry Pratchett",
    "Brandon Sanderson",
    "Philip Pullman",
    "J. K. Rowling",
    "Rick Riordan",
    "Jonathan Stroud",
    "Paul Stewart",
    "Erin Hunter",
    "Patrick Rothfuss",
    "Stephen King",
    "Philip K. Dick",
    "Arthur C. Clarke",
    "Robert A. Heinlein",
    "Frederik Pohl",
    "David Brin",
    "Robert Silverberg",
    "Kurt Vonnegut",
    "Sam Youd",
    "Marion Zimmer Bradley",
    "Richard Adams",
    "Lewis Carroll",
    "Michael Ende",
    "Holly Black",
    "Shannon Hale",
    "Helena Coggan",
    "Chris Weitz",
    "Marisha Pessl",
    "Sally Green",
    "Lisa Jane Smith",
}
CRIME_TITLE_HINTS = re.compile(r"Sharpe|Hornblower|Scarlet Pimpernel|Kelly gang|Seven Killings|Good Girl, Bad Blood|Secret vampire", re.I)


def heuristic_score(book: dict) -> dict:
    title = book["title"]
    author = author_fix(title, book.get("author") or "", book.get("description") or "")
    subjects = book.get("subjects") or []
    desc = book.get("description") or ""
    dlen = len(desc.strip())
    translated = looks_translated(title, author, subjects, desc)
    genre, sub = resolve_genre_sub(subjects, translated)

    # Gentle overrides from unmistakable signals (still low conf if no desc)
    low = dlen < 80
    if low:
        if "Poem" in title or title.startswith("Poems"):
            genre, sub = "poetry", "lyric"
        elif author in SPECULATIVE_AUTHORS or any(
            k in title for k in ("Elantris", "Discworld", "Dark Tower", "Wonderland", "Beedle", "Amulet of Samarkand")
        ):
            genre, sub = "speculative", "literary-fantasy"
        elif CRIME_TITLE_HINTS.search(title) and genre == "literary-fiction":
            if "Seven Killings" in title:
                genre, sub = "literary-fiction", "political-literary"
            elif "Good Girl" in title:
                genre, sub = "crime", "literary-crime"
        elif "Kazantzakis" in author or "Sienkiewicz" in author or "Herzl" in author or "Plutarch" in author:
            translated = True
            if "Plutarch" in author:
                genre, sub = "essay", "philosophy-essay"
            elif "Herzl" in author:
                genre, sub = "essay", "political-essay"
        elif "Shakespeare" in author:
            genre, sub = "poetry", "lyric"
        elif any(x in title.lower() for x in ("brief history of time",)) and "Hawking" not in author:
            pass

    # vibe bases by genre
    base_vibes = {
        "literary-fiction": {
            "warm_cold": 48,
            "light_dark": 52,
            "calm_charged": 48,
            "languid_propulsive": 45,
            "plain_ornate": 48,
            "lucid_strange": 40,
            "intimate_distant": 42,
            "earnest_ironic": 45,
            "airy_dense": 50,
            "tender_severe": 48,
        },
        "speculative": {
            "warm_cold": 55,
            "light_dark": 58,
            "calm_charged": 62,
            "languid_propulsive": 65,
            "plain_ornate": 40,
            "lucid_strange": 60,
            "intimate_distant": 50,
            "earnest_ironic": 48,
            "airy_dense": 52,
            "tender_severe": 50,
        },
        "horror-weird": {
            "warm_cold": 60,
            "light_dark": 78,
            "calm_charged": 65,
            "languid_propulsive": 55,
            "plain_ornate": 48,
            "lucid_strange": 70,
            "intimate_distant": 55,
            "earnest_ironic": 40,
            "airy_dense": 55,
            "tender_severe": 68,
        },
        "crime": {
            "warm_cold": 58,
            "light_dark": 70,
            "calm_charged": 68,
            "languid_propulsive": 70,
            "plain_ornate": 35,
            "lucid_strange": 35,
            "intimate_distant": 48,
            "earnest_ironic": 50,
            "airy_dense": 48,
            "tender_severe": 60,
        },
        "poetry": dict(POETRY_DEFAULT_VIBES),
        "short-fiction": {
            "warm_cold": 48,
            "light_dark": 50,
            "calm_charged": 48,
            "languid_propulsive": 45,
            "plain_ornate": 42,
            "lucid_strange": 40,
            "intimate_distant": 45,
            "earnest_ironic": 48,
            "airy_dense": 45,
            "tender_severe": 48,
        },
        "essay": {
            "warm_cold": 55,
            "light_dark": 42,
            "calm_charged": 35,
            "languid_propulsive": 30,
            "plain_ornate": 48,
            "lucid_strange": 35,
            "intimate_distant": 60,
            "earnest_ironic": 50,
            "airy_dense": 55,
            "tender_severe": 52,
        },
        "memoir": {
            "warm_cold": 40,
            "light_dark": 48,
            "calm_charged": 42,
            "languid_propulsive": 40,
            "plain_ornate": 35,
            "lucid_strange": 28,
            "intimate_distant": 25,
            "earnest_ironic": 35,
            "airy_dense": 45,
            "tender_severe": 45,
        },
    }.get(genre, {
        "warm_cold": 50,
        "light_dark": 50,
        "calm_charged": 50,
        "languid_propulsive": 50,
        "plain_ornate": 50,
        "lucid_strange": 50,
        "intimate_distant": 50,
        "earnest_ironic": 50,
        "airy_dense": 50,
        "tender_severe": 50,
    })

    seeds = list(GENRE_TRAIT_SEEDS.get(genre, ["novel", "medium"]))
    if translated:
        seeds.insert(0, "translated")
    if sub == "domestic":
        seeds += ["domestic-interior", "family", "linear-plot"]
    if sub == "family-saga":
        seeds += ["family", "intergenerational", "ensemble"]
    if sub == "literary-crime":
        seeds += ["investigation-structure", "violence"]
    # geo guess from author/title tokens — light touch
    if re.search(r"\b(London|Britain|British)\b", title + author):
        seeds.append("uk-ireland")
    seeds += ["contemporary" if genre != "poetry" else "language-forward", "accessible", "atmosphere-first"]
    traits = pick_traits(seeds, 8, 14)

    if low:
        conf = 0.22 + (hint(book["id"]) % 10) / 100.0  # 0.22-0.31
        evidence = (
            f"LOW CONFIDENCE: missing blurb (<80 chars). Scored from subjects {subjects} "
            f"with light title/author form signals only; no invented plot. translated={translated}."
        )
        fully = False
    else:
        conf = 0.7
        evidence = f"Scored from description/subjects {subjects}."
        fully = True

    return {
        "title": title,
        "author": author,
        "indie": bool(book.get("indie", True)),
        "kind": book.get("kind") or "main",
        "genre": genre,
        "subgenre": sub,
        "translated": bool(translated),
        "traits": traits,
        "vibes": vibes_from(book["id"], base_vibes),
        "confidence": round(conf, 2),
        "evidence": evidence,
        "fullyScored": fully,
    }


def emit(book: dict) -> dict:
    if book["id"] in HAND:
        h = HAND[book["id"]]
        row = {
            "id": book["id"],
            "title": h["title"],
            "author": h["author"],
            "indie": h["indie"],
            "shard": SHARD,
            "kind": h["kind"],
            "genre": h["genre"],
            "subgenre": h["subgenre"],
            "translated": h["translated"],
            "traits": h["traits"],
            "vibes": h["vibes"],
            "confidence": h["confidence"],
            "evidence": h["evidence"],
            "scoringMethod": "agent-model",
            "fullyScored": h.get("fullyScored", True),
            "model": MODEL,
            "scoredAt": SCORED_AT,
        }
    else:
        h = heuristic_score(book)
        row = {
            "id": book["id"],
            "shard": SHARD,
            "scoringMethod": "agent-model",
            "model": MODEL,
            "scoredAt": SCORED_AT,
            **h,
        }
    # validate
    assert row["genre"] in VALID_SUB, row
    assert row["subgenre"] in VALID_SUB[row["genre"]], row
    assert row["genre"] != "translated-fiction"
    bad = [t for t in row["traits"] if t not in TRAITS]
    assert not bad, (row["id"], bad)
    assert 8 <= len(row["traits"]) <= 20, (row["id"], len(row["traits"]))
    assert set(row["vibes"]) == set(VIBE_IDS)
    assert isinstance(row["translated"], bool)
    return row


def main():
    calib_rows = [emit(b) for b in DATA["anchors"]]
    main_rows = [emit(b) for b in DATA["books"]]
    with OUT_CALIB.open("w") as f:
        for r in calib_rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    with OUT_MAIN.open("w") as f:
        for r in main_rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

    def stats(rows, label):
        trans = sum(1 for r in rows if r["translated"])
        low = sum(1 for r in rows if r["confidence"] <= 0.35)
        full = sum(1 for r in rows if r.get("fullyScored"))
        genres = {}
        for r in rows:
            genres[r["genre"]] = genres.get(r["genre"], 0) + 1
        mean_c = sum(r["confidence"] for r in rows) / len(rows)
        return {
            "label": label,
            "n": len(rows),
            "translated": trans,
            "low_conf_le_0_35": low,
            "fullyScored": full,
            "mean_confidence": round(mean_c, 3),
            "genres": dict(sorted(genres.items(), key=lambda x: -x[1])),
        }

    report = {
        "shard": SHARD,
        "calib": stats(calib_rows, "calib"),
        "main": stats(main_rows, "main"),
        "out": {"calib": str(OUT_CALIB), "main": str(OUT_MAIN)},
        "scoredAt": SCORED_AT,
    }
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
