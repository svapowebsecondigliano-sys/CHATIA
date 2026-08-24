import { db } from "../database";
import { toolEvents } from "../database/schema";

/**
 * Conversazione corrente per il log dei tool. La stream route la imposta
 * prima di far girare l'agente (una richiesta = un turno = un contesto).
 */
let currentConversationId: string | null = null;

export function setToolContext(conversationId: string | null) {
  currentConversationId = conversationId;
}

export async function logToolEvent(
  tool: string,
  query: string | undefined,
  resultCount: number,
  durationMs: number,
) {
  try {
    await db.insert(toolEvents).values({
      conversationId: currentConversationId,
      tool,
      query: query ?? null,
      resultCount,
      durationMs,
    });
  } catch {
    // il log non deve mai far fallire un tool
  }
}

export function getToolContext() {
  return currentConversationId;
}
