import { ORPCError } from "@orpc/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { base } from "../__core/app";
import { catalogStats } from "../catalog/queries";
import { db } from "../database";
import { conversations, faqs, messages } from "../database/schema";

const newId = () => crypto.randomUUID();

export const chat = {
  /** Crea (o riusa) una conversazione per il visitatore. */
  start: base
    .input(
      z.object({
        conversationId: z.string().optional(),
        channel: z.enum(["chat", "widget"]).default("chat"),
        visitorId: z.string().optional(),
      }),
    )
    .handler(async ({ input }) => {
      if (input.conversationId) {
        const [existing] = await db
          .select()
          .from(conversations)
          .where(eq(conversations.id, input.conversationId));
        if (existing) return existing;
      }
      const [created] = await db
        .insert(conversations)
        .values({
          id: input.conversationId ?? newId(),
          channel: input.channel,
          visitorId: input.visitorId ?? null,
        })
        .returning();
      return created!;
    }),

  history: base
    .input(z.object({ conversationId: z.string() }))
    .handler(async ({ input }) => {
      const rows = await db
        .select()
        .from(messages)
        .where(eq(messages.conversationId, input.conversationId))
        .orderBy(messages.createdAt);
      return rows;
    }),

  /** Persistenza dei turni: la stream route salva l'utente, il client l'assistente. */
  saveMessage: base
    .input(
      z.object({
        conversationId: z.string(),
        role: z.enum(["user", "assistant"]),
        content: z.string(),
        toolCalls: z
          .array(z.object({ name: z.string(), summary: z.string().optional() }))
          .optional(),
      }),
    )
    .handler(async ({ input }) => {
      const [conversation] = await db
        .select()
        .from(conversations)
        .where(eq(conversations.id, input.conversationId));
      if (!conversation) throw new ORPCError("NOT_FOUND", { message: "Conversazione inesistente" });

      const [saved] = await db
        .insert(messages)
        .values({
          id: newId(),
          conversationId: input.conversationId,
          role: input.role,
          content: input.content,
          toolCalls: input.toolCalls ? JSON.stringify(input.toolCalls) : null,
        })
        .returning();

      const title =
        conversation.messageCount === 0 && input.role === "user"
          ? input.content.slice(0, 60)
          : conversation.title;

      await db
        .update(conversations)
        .set({
          messageCount: sql`${conversations.messageCount} + 1`,
          updatedAt: new Date(),
          title,
        })
        .where(eq(conversations.id, input.conversationId));

      return saved!;
    }),

  rate: base
    .input(z.object({ messageId: z.string(), feedback: z.enum(["up", "down"]) }))
    .handler(async ({ input }) => {
      await db
        .update(messages)
        .set({ feedback: input.feedback })
        .where(eq(messages.id, input.messageId));
      return { ok: true };
    }),

  /** Suggerimenti iniziali: FAQ pubblicate più consultate + fallback statico. */
  suggestions: base.handler(async () => {
    const rows = await db
      .select()
      .from(faqs)
      .where(eq(faqs.published, true))
      .orderBy(desc(faqs.hits), faqs.position)
      .limit(4);
    const fromFaq = rows.map((r) => r.question);
    const fallback = [
      "Qual è la migliore pod compatta sotto i 25 euro?",
      "Meglio Xros 4 Mini o Argus P2?",
      "Ogni quanto va cambiata la resistenza?",
      "Come funziona il confronto prezzi di ComparaSvapo?",
    ];
    return [...fromFaq, ...fallback].slice(0, 4);
  }),

  status: base.handler(async () => {
    const stats = await catalogStats();
    return { catalog: stats, model: process.env.AI_MODEL || "anthropic/claude-sonnet-4.6" };
  }),
};
