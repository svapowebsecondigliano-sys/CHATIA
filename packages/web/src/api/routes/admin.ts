import { ORPCError } from "@orpc/server";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { base } from "../__core/app";
import { catalogStats } from "../catalog/queries";
import { db } from "../database";
import { conversations, faqs, kbArticles, messages, tickets, toolEvents } from "../database/schema";

/** Middleware: ogni procedura admin richiede l'header x-admin-password. */
const adminOnly = base.use(async ({ context, next }) => {
  const headers = context.headers as Record<string, string | undefined> | Headers | undefined;
  const provided =
    headers instanceof Headers
      ? headers.get("x-admin-password")
      : (headers?.["x-admin-password"] as string | undefined);
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) throw new ORPCError("FORBIDDEN", { message: "ADMIN_PASSWORD non configurata" });
  if (provided !== expected) throw new ORPCError("UNAUTHORIZED", { message: "Password errata" });
  return next();
});

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 70);

export const admin = {
  login: base.input(z.object({ password: z.string() })).handler(({ input }) => {
    if (!process.env.ADMIN_PASSWORD)
      throw new ORPCError("FORBIDDEN", { message: "ADMIN_PASSWORD non configurata" });
    if (input.password !== process.env.ADMIN_PASSWORD)
      throw new ORPCError("UNAUTHORIZED", { message: "Password errata" });
    return { ok: true };
  }),

  stats: adminOnly.handler(async () => {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [conv] = await db.select({ n: sql<number>`count(*)` }).from(conversations);
    const [msg] = await db.select({ n: sql<number>`count(*)` }).from(messages);
    const [openTickets] = await db
      .select({ n: sql<number>`count(*)` })
      .from(tickets)
      .where(eq(tickets.status, "aperto"));
    const [allTickets] = await db.select({ n: sql<number>`count(*)` }).from(tickets);
    const [kbCount] = await db.select({ n: sql<number>`count(*)` }).from(kbArticles);
    const [faqCount] = await db.select({ n: sql<number>`count(*)` }).from(faqs);
    const [down] = await db
      .select({ n: sql<number>`count(*)` })
      .from(messages)
      .where(eq(messages.feedback, "down"));

    const topTools = await db
      .select({ tool: toolEvents.tool, n: sql<number>`count(*)` })
      .from(toolEvents)
      .where(gte(toolEvents.createdAt, since))
      .groupBy(toolEvents.tool)
      .orderBy(desc(sql`count(*)`));

    const emptyResults = await db
      .select({ query: toolEvents.query, tool: toolEvents.tool, createdAt: toolEvents.createdAt })
      .from(toolEvents)
      .where(eq(toolEvents.resultCount, 0))
      .orderBy(desc(toolEvents.createdAt))
      .limit(8);

    return {
      conversations: conv?.n ?? 0,
      messages: msg?.n ?? 0,
      openTickets: openTickets?.n ?? 0,
      totalTickets: allTickets?.n ?? 0,
      kbArticles: kbCount?.n ?? 0,
      faqs: faqCount?.n ?? 0,
      negativeFeedback: down?.n ?? 0,
      topTools,
      emptyResults,
      catalog: await catalogStats(),
    };
  }),

  conversations: adminOnly
    .input(z.object({ limit: z.number().default(50), channel: z.string().optional() }))
    .handler(async ({ input }) => {
      const rows = await db
        .select()
        .from(conversations)
        .where(input.channel ? eq(conversations.channel, input.channel) : undefined)
        .orderBy(desc(conversations.updatedAt))
        .limit(input.limit);
      return rows;
    }),

  conversationMessages: adminOnly
    .input(z.object({ conversationId: z.string() }))
    .handler(async ({ input }) => {
      const rows = await db
        .select()
        .from(messages)
        .where(eq(messages.conversationId, input.conversationId))
        .orderBy(messages.createdAt);
      const events = await db
        .select()
        .from(toolEvents)
        .where(eq(toolEvents.conversationId, input.conversationId))
        .orderBy(toolEvents.createdAt);
      return { messages: rows, toolEvents: events };
    }),

  deleteConversation: adminOnly
    .input(z.object({ id: z.string() }))
    .handler(async ({ input }) => {
      await db.delete(messages).where(eq(messages.conversationId, input.id));
      await db.delete(conversations).where(eq(conversations.id, input.id));
      return { ok: true };
    }),

  tickets: adminOnly
    .input(z.object({ status: z.string().optional() }))
    .handler(async ({ input }) => {
      const rows = await db
        .select()
        .from(tickets)
        .where(input.status ? eq(tickets.status, input.status) : undefined)
        .orderBy(desc(tickets.createdAt));
      return rows;
    }),

  updateTicket: adminOnly
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["aperto", "in_lavorazione", "risolto", "chiuso"]).optional(),
        priority: z.enum(["bassa", "media", "alta"]).optional(),
        internalNote: z.string().optional(),
      }),
    )
    .handler(async ({ input }) => {
      const { id, ...patch } = input;
      const [row] = await db
        .update(tickets)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(tickets.id, id))
        .returning();
      if (!row) throw new ORPCError("NOT_FOUND", { message: "Ticket inesistente" });
      return row;
    }),

  kbList: adminOnly.handler(() => db.select().from(kbArticles).orderBy(desc(kbArticles.updatedAt))),

  kbUpsert: adminOnly
    .input(
      z.object({
        id: z.number().optional(),
        title: z.string().min(3),
        content: z.string().min(10),
        category: z.string().default("generale"),
        keywords: z.string().default(""),
        published: z.boolean().default(true),
      }),
    )
    .handler(async ({ input }) => {
      const { id, ...data } = input;
      if (id) {
        const [row] = await db
          .update(kbArticles)
          .set({ ...data, updatedAt: new Date() })
          .where(eq(kbArticles.id, id))
          .returning();
        return row!;
      }
      const [row] = await db
        .insert(kbArticles)
        .values({ ...data, slug: `${slugify(data.title)}-${Date.now().toString(36).slice(-4)}` })
        .returning();
      return row!;
    }),

  kbDelete: adminOnly.input(z.object({ id: z.number() })).handler(async ({ input }) => {
    await db.delete(kbArticles).where(eq(kbArticles.id, input.id));
    return { ok: true };
  }),

  faqList: adminOnly.handler(() => db.select().from(faqs).orderBy(faqs.position, faqs.id)),

  faqUpsert: adminOnly
    .input(
      z.object({
        id: z.number().optional(),
        question: z.string().min(5),
        answer: z.string().min(5),
        category: z.string().default("generale"),
        position: z.number().default(0),
        published: z.boolean().default(true),
      }),
    )
    .handler(async ({ input }) => {
      const { id, ...data } = input;
      if (id) {
        const [row] = await db
          .update(faqs)
          .set({ ...data, updatedAt: new Date() })
          .where(eq(faqs.id, id))
          .returning();
        return row!;
      }
      const [row] = await db.insert(faqs).values(data).returning();
      return row!;
    }),

  faqDelete: adminOnly.input(z.object({ id: z.number() })).handler(async ({ input }) => {
    await db.delete(faqs).where(eq(faqs.id, input.id));
    return { ok: true };
  }),

  /** Conversazioni con feedback negativo: coda di lavoro per migliorare la KB. */
  needsAttention: adminOnly.handler(async () => {
    const rows = await db
      .select({
        id: messages.id,
        conversationId: messages.conversationId,
        content: messages.content,
        createdAt: messages.createdAt,
      })
      .from(messages)
      .where(and(eq(messages.role, "assistant"), eq(messages.feedback, "down")))
      .orderBy(desc(messages.createdAt))
      .limit(20);
    return rows;
  }),
};
