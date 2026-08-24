import type { RouterClient } from "@orpc/server";
import { createAgentUIStreamResponse } from "ai";
import { createApp } from "./__core/app";
import { agent } from "./agent";
import { setToolContext } from "./agent/log";
import { db } from "./database";
import { conversations, messages as messagesTable } from "./database/schema";
import { eq, sql } from "drizzle-orm";
import { admin } from "./routes/admin";
import { chat } from "./routes/chat";
import { ping } from "./routes/ping";

export const router = {
  ping,
  chat,
  admin,
};

export type AppRouter = typeof router;
/** Typed client for the router — used by the web client. */
export type AppRouterClient = RouterClient<AppRouter>;

const app = createApp(router);

interface UIPart {
  type: string;
  text?: string;
}
interface UIMessage {
  id?: string;
  role: string;
  parts?: UIPart[];
}

function textOf(message: UIMessage | undefined) {
  if (!message?.parts) return "";
  return message.parts
    .filter((p) => p.type === "text" && typeof p.text === "string")
    .map((p) => p.text)
    .join("\n")
    .trim();
}

/** Streaming dell'agente — unica route non-oRPC (risposta in streaming). */
app.post("/api/agent/messages", async (c) => {
  const body = (await c.req.json()) as { messages: UIMessage[]; conversationId?: string };
  const conversationId = body.conversationId ?? null;
  setToolContext(conversationId);

  if (conversationId) {
    const last = body.messages.at(-1);
    if (last?.role === "user") {
      const content = textOf(last);
      const [conversation] = await db
        .select()
        .from(conversations)
        .where(eq(conversations.id, conversationId));
      if (conversation) {
        await db.insert(messagesTable).values({
          id: crypto.randomUUID(),
          conversationId,
          role: "user",
          content,
        });
        await db
          .update(conversations)
          .set({
            messageCount: sql`${conversations.messageCount} + 1`,
            updatedAt: new Date(),
            title:
              conversation.messageCount === 0 ? content.slice(0, 60) || conversation.title : conversation.title,
          })
          .where(eq(conversations.id, conversationId));
      }
    }
  }

  return createAgentUIStreamResponse({ agent, uiMessages: body.messages as never });
});

export default app;
