import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";

export const publishers = sqliteTable("publishers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  country: text("country").notNull(),
  city: text("city"),
  website: text("website"),
  blurb: text("blurb"),
  indie: integer("indie", { mode: "boolean" }).notNull().default(true),
});

export const books = sqliteTable(
  "books",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    author: text("author").notNull(),
    isbn13: text("isbn13"),
    isbn10: text("isbn10"),
    description: text("description"),
    // v2 taxonomy
    genre: text("genre").notNull().default("literary-fiction"),
    subgenre: text("subgenre").notNull().default("domestic"),
    traits: text("traits").notNull().default("[]"), // JSON string[]
    // legacy JSON fields kept for migration compatibility
    genres: text("genres").notNull().default("[]"),
    themes: text("themes").notNull().default("[]"),
    coverUrl: text("cover_url"),
    publisherId: text("publisher_id").references(() => publishers.id),
    publisherName: text("publisher_name"),
    publisherUrl: text("publisher_url"),
    openLibraryId: text("open_library_id"),
    googleBooksId: text("google_books_id"),
    wikidataId: text("wikidata_id"),
    year: integer("year"),
    language: text("language").default("en"),
    indie: integer("indie", { mode: "boolean" }).notNull().default(false),
    /** Translation status — NOT a genre. literary-fiction + translated=true is valid. */
    translated: integer("translated", { mode: "boolean" }).notNull().default(false),
    /** indie | mainstream | llm-lookup | heuristic-lookup | seed */
    source: text("source").notNull().default("seed"),
    receptionSummary: text("reception_summary"),
    themeKey: text("theme_key"),
    scoringMethod: text("scoring_method").default("unscored"), // llm | rubric-text | rubric-thin | unscored
    fullyScored: integer("fully_scored", { mode: "boolean" }).notNull().default(false),
    /** 0–1 evidence quality for vibe/trait scores */
    scoreConfidence: real("score_confidence").notNull().default(0),
    /** What text/evidence drove the score */
    scoreEvidence: text("score_evidence"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => ({
    titleIdx: index("books_title_idx").on(t.title),
    indieIdx: index("books_indie_idx").on(t.indie),
    isbnIdx: index("books_isbn_idx").on(t.isbn13),
    genreIdx: index("books_genre_idx").on(t.genre),
    scoredIdx: index("books_fully_scored_idx").on(t.fullyScored),
  })
);

/** 10 bipolar vibe dimensions, each 0–100 */
export const vibeScores = sqliteTable("vibe_scores", {
  bookId: text("book_id")
    .primaryKey()
    .references(() => books.id),
  warm_cold: real("warm_cold").notNull().default(50),
  light_dark: real("light_dark").notNull().default(50),
  calm_charged: real("calm_charged").notNull().default(50),
  languid_propulsive: real("languid_propulsive").notNull().default(50),
  plain_ornate: real("plain_ornate").notNull().default(50),
  lucid_strange: real("lucid_strange").notNull().default(50),
  intimate_distant: real("intimate_distant").notNull().default(50),
  earnest_ironic: real("earnest_ironic").notNull().default(50),
  airy_dense: real("airy_dense").notNull().default(50),
  tender_severe: real("tender_severe").notNull().default(50),
});

export type Book = typeof books.$inferSelect;
export type Publisher = typeof publishers.$inferSelect;
export type VibeScoreRow = typeof vibeScores.$inferSelect;
