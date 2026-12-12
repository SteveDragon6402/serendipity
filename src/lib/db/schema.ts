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
    genres: text("genres").notNull().default("[]"), // JSON string[]
    themes: text("themes").notNull().default("[]"), // JSON string[]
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
    source: text("source").notNull().default("seed"),
    receptionSummary: text("reception_summary"),
    themeKey: text("theme_key"), // preferred site theme
    embedding: text("embedding"), // JSON number[] vibe+genre embedding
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
  })
);

export const vibeScores = sqliteTable(
  "vibe_scores",
  {
    bookId: text("book_id")
      .primaryKey()
      .references(() => books.id),
    melancholy: real("melancholy").notNull().default(0),
    wry: real("wry").notNull().default(0),
    lyrical: real("lyrical").notNull().default(0),
    propulsive: real("propulsive").notNull().default(0),
    strange: real("strange").notNull().default(0),
    cosy: real("cosy").notNull().default(0),
    political: real("political").notNull().default(0),
    intimate: real("intimate").notNull().default(0),
    austere: real("austere").notNull().default(0),
    lush: real("lush").notNull().default(0),
    eerie: real("eerie").notNull().default(0),
    playful: real("playful").notNull().default(0),
    meditative: real("meditative").notNull().default(0),
    visceral: real("visceral").notNull().default(0),
  }
);

export const vibeEdges = sqliteTable(
  "vibe_edges",
  {
    id: text("id").primaryKey(),
    fromBookId: text("from_book_id")
      .notNull()
      .references(() => books.id),
    toBookId: text("to_book_id")
      .notNull()
      .references(() => books.id),
    weight: real("weight").notNull(),
    sharedVibes: text("shared_vibes").notNull().default("[]"),
  },
  (t) => ({
    fromIdx: index("vibe_edges_from_idx").on(t.fromBookId),
    toIdx: index("vibe_edges_to_idx").on(t.toBookId),
  })
);

export type Book = typeof books.$inferSelect;
export type Publisher = typeof publishers.$inferSelect;
export type VibeScore = typeof vibeScores.$inferSelect;

export const VIBE_KEYS = [
  "melancholy",
  "wry",
  "lyrical",
  "propulsive",
  "strange",
  "cosy",
  "political",
  "intimate",
  "austere",
  "lush",
  "eerie",
  "playful",
  "meditative",
  "visceral",
] as const;

export type VibeKey = (typeof VIBE_KEYS)[number];
