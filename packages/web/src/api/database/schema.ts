import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * DB PROPRIO di ComparaSvapo AI — conversazioni, ticket, knowledge base, FAQ.
 * Il catalogo (prodotti/articoli) NON vive qui: viene letto in sola lettura
 * dal DB Turso di ComparaSvapo (src/api/catalog).
 */

export const conversations = sqliteTable(
  "conversations",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull().default("Nuova conversazione"),
    channel: text("channel").notNull().default("chat"), // chat | widget
    visitorId: text("visitor_id"),
    status: text("status").notNull().default("open"), // open | closed
    messageCount: integer("message_count").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("conversations_updated_idx").on(t.updatedAt)],
);

export const messages = sqliteTable(
  "messages",
  {
    id: text("id").primaryKey(),
    conversationId: text("conversation_id").notNull(),
    role: text("role").notNull(), // user | assistant
    content: text("content").notNull().default(""),
    /** JSON: elenco tool usati [{ name, input, summary }] */
    toolCalls: text("tool_calls"),
    feedback: text("feedback"), // up | down | null
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("messages_conversation_idx").on(t.conversationId)],
);

export const tickets = sqliteTable(
  "tickets",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    code: text("code").notNull().unique(),
    conversationId: text("conversation_id"),
    name: text("name").notNull(),
    email: text("email").notNull(),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    category: text("category").notNull().default("altro"), // prodotto | ordine | tecnico | partner | altro
    priority: text("priority").notNull().default("media"), // bassa | media | alta
    status: text("status").notNull().default("aperto"), // aperto | in_lavorazione | risolto | chiuso
    internalNote: text("internal_note"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("tickets_status_idx").on(t.status)],
);

export const kbArticles = sqliteTable(
  "kb_articles",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    category: text("category").notNull().default("generale"),
    /** parole chiave separate da virgola, usate dal retrieval */
    keywords: text("keywords").notNull().default(""),
    published: integer("published", { mode: "boolean" }).notNull().default(true),
    hits: integer("hits").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("kb_category_idx").on(t.category)],
);

export const faqs = sqliteTable("faqs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  category: text("category").notNull().default("generale"),
  position: integer("position").notNull().default(0),
  published: integer("published", { mode: "boolean" }).notNull().default(true),
  hits: integer("hits").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/** Log di ogni esecuzione tool — analytics admin */
export const toolEvents = sqliteTable("tool_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  conversationId: text("conversation_id"),
  tool: text("tool").notNull(),
  query: text("query"),
  resultCount: integer("result_count").notNull().default(0),
  durationMs: integer("duration_ms").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});
