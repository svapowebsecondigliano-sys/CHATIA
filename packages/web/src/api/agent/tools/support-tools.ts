import { tool } from "ai";
import { and, eq } from "drizzle-orm";
import z from "zod";
import { db } from "../../database";
import { faqs, kbArticles, tickets } from "../../database/schema";
import { logToolEvent, getToolContext } from "../log";

function terms(query: string) {
  return query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

function score(text: string, t: string[]) {
  const h = text.toLowerCase();
  let s = 0;
  for (const term of t) if (h.includes(term)) s += term.length > 4 ? 3 : 1;
  return s;
}

export const searchKnowledgeBaseTool = tool({
  description:
    "Cerca nella knowledge base interna e nelle FAQ di ComparaSvapo (spedizioni, resi, come funziona il comparatore, programma partner, normativa, assistenza). Usalo SEMPRE come primo tool per domande su servizio, policy o funzionamento del sito.",
  inputSchema: z.object({
    query: z.string().describe("Domanda o argomento dell'utente"),
    limit: z.number().min(1).max(6).optional(),
  }),
  async execute({ query, limit }) {
    const started = Date.now();
    const t = terms(query);
    const [articles, faqRows] = await Promise.all([
      db.select().from(kbArticles).where(eq(kbArticles.published, true)),
      db.select().from(faqs).where(eq(faqs.published, true)),
    ]);

    const scoredArticles = articles
      .map((a) => ({ a, s: score(`${a.title} ${a.keywords} ${a.content}`, t) }))
      .filter((x) => x.s > 0)
      .sort((x, y) => y.s - x.s)
      .slice(0, limit ?? 3);

    const scoredFaqs = faqRows
      .map((f) => ({ f, s: score(`${f.question} ${f.answer}`, t) }))
      .filter((x) => x.s > 0)
      .sort((x, y) => y.s - x.s)
      .slice(0, limit ?? 3);

    const total = scoredArticles.length + scoredFaqs.length;
    await logToolEvent("searchKnowledgeBase", query, total, Date.now() - started);

    // hit counter per le analytics admin
    await Promise.all([
      ...scoredArticles.map((x) =>
        db.update(kbArticles).set({ hits: x.a.hits + 1 }).where(eq(kbArticles.id, x.a.id)),
      ),
      ...scoredFaqs.map((x) =>
        db.update(faqs).set({ hits: x.f.hits + 1 }).where(eq(faqs.id, x.f.id)),
      ),
    ]).catch(() => undefined);

    return {
      count: total,
      articles: scoredArticles.map((x) => ({
        slug: x.a.slug,
        title: x.a.title,
        category: x.a.category,
        content: x.a.content,
      })),
      faqs: scoredFaqs.map((x) => ({
        question: x.f.question,
        answer: x.f.answer,
        category: x.f.category,
      })),
    };
  },
});

export const createTicketTool = tool({
  description:
    "Apre un ticket di assistenza umana. Usalo SOLO dopo aver raccolto nome, email e descrizione del problema, e solo quando la knowledge base e il catalogo non bastano o l'utente chiede esplicitamente un umano. Non inventare mai i dati di contatto.",
  inputSchema: z.object({
    name: z.string().min(2).describe("Nome dell'utente"),
    email: z.string().email().describe("Email fornita dall'utente"),
    subject: z.string().min(3).describe("Oggetto sintetico"),
    message: z.string().min(5).describe("Descrizione completa del problema"),
    category: z
      .enum(["prodotto", "ordine", "tecnico", "partner", "altro"])
      .default("altro")
      .describe("Categoria del ticket"),
    priority: z.enum(["bassa", "media", "alta"]).default("media"),
  }),
  async execute(input) {
    const started = Date.now();
    const code = `TCK-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const [ticket] = await db
      .insert(tickets)
      .values({ ...input, code, conversationId: getToolContext() })
      .returning();
    await logToolEvent("createTicket", input.subject, 1, Date.now() - started);
    return {
      created: true,
      code: ticket?.code ?? code,
      status: ticket?.status ?? "aperto",
      message:
        "Ticket registrato. Il team ComparaSvapo risponde all'email indicata, di norma entro 24 ore lavorative.",
    };
  },
});

/** Usato dall'admin per verificare che una FAQ esista già prima di duplicarla. */
export async function faqExists(question: string) {
  const rows = await db
    .select()
    .from(faqs)
    .where(and(eq(faqs.question, question), eq(faqs.published, true)));
  return rows.length > 0;
}
