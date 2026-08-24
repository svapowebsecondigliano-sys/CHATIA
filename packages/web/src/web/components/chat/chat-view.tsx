import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { ArrowUp, RotateCcw, Sparkles, ThumbsDown, ThumbsUp } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { client } from "../../lib/api";
import { Markdown } from "../../lib/markdown";
import { ToolCard } from "./tool-cards";

interface Part {
  type: string;
  text?: string;
  state?: string;
  input?: unknown;
  output?: unknown;
}

const VISITOR_KEY = "comparasvapo-visitor";
const CONVERSATION_KEY = "comparasvapo-conversation";

function ids(channel: "chat" | "widget") {
  let visitorId = "";
  let conversationId = "";
  try {
    visitorId = localStorage.getItem(VISITOR_KEY) ?? "";
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem(VISITOR_KEY, visitorId);
    }
    conversationId = sessionStorage.getItem(`${CONVERSATION_KEY}-${channel}`) ?? "";
    if (!conversationId) {
      conversationId = crypto.randomUUID();
      sessionStorage.setItem(`${CONVERSATION_KEY}-${channel}`, conversationId);
    }
  } catch {
    visitorId = visitorId || crypto.randomUUID();
    conversationId = conversationId || crypto.randomUUID();
  }
  return { visitorId, conversationId };
}

export function ChatView({
  channel = "chat",
  compact = false,
}: {
  channel?: "chat" | "widget";
  compact?: boolean;
}) {
  const [{ visitorId, conversationId }, setSession] = useState(() => ids(channel));
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [ratings, setRatings] = useState<Record<string, "up" | "down">>({});
  const savedRef = useRef<Set<string>>(new Set());
  const savedIdMap = useRef<Map<string, string>>(new Map());
  const bottomRef = useRef<HTMLDivElement>(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/agent/messages",
        body: { conversationId },
      }),
    [conversationId],
  );

  const { messages, sendMessage, status, setMessages } = useChat({ transport });

  useEffect(() => {
    client.chat.start({ conversationId, channel, visitorId }).catch(() => undefined);
  }, [conversationId, channel, visitorId]);

  useEffect(() => {
    client.chat
      .suggestions()
      .then(setSuggestions)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  // persiste la risposta dell'assistente a fine streaming
  useEffect(() => {
    if (status !== "ready") return;
    const last = messages.at(-1);
    if (!last || last.role !== "assistant" || savedRef.current.has(last.id)) return;
    const parts = (last.parts ?? []) as Part[];
    const content = parts
      .filter((p) => p.type === "text")
      .map((p) => p.text ?? "")
      .join("\n")
      .trim();
    if (!content) return;
    savedRef.current.add(last.id);
    const toolCalls = parts
      .filter((p) => p.type.startsWith("tool-"))
      .map((p) => ({ name: p.type.replace(/^tool-/, "") }));
    client.chat
      .saveMessage({ conversationId, role: "assistant", content, toolCalls })
      .then((saved) => {
        savedRef.current.add(saved.id);
        savedIdMap.current.set(last.id, saved.id);
      })
      .catch(() => undefined);
  }, [status, messages, conversationId]);

  const busy = status === "streaming" || status === "submitted";

  const submit = (text: string) => {
    const value = text.trim();
    if (!value || busy) return;
    sendMessage({ text: value });
    setInput("");
  };

  const rate = (uiId: string, feedback: "up" | "down") => {
    setRatings((r) => ({ ...r, [uiId]: feedback }));
    const messageId = savedIdMap.current.get(uiId);
    if (messageId) client.chat.rate({ messageId, feedback }).catch(() => undefined);
  };

  const reset = () => {
    const next = crypto.randomUUID();
    try {
      sessionStorage.setItem(`${CONVERSATION_KEY}-${channel}`, next);
    } catch {
      // ignore
    }
    savedRef.current = new Set();
    savedIdMap.current = new Map();
    setMessages([]);
    setSession({ visitorId, conversationId: next });
  };

  const empty = messages.length === 0;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className={compact ? "px-3.5 py-4" : "mx-auto w-full max-w-[820px] px-5 py-8"}>
          {empty ? (
            <div className="rise-in flex flex-col items-start gap-5 pt-2">
              <span className="grad-accent glow-accent flex size-11 items-center justify-center rounded-[14px]">
                <Sparkles className="size-5 text-white" />
              </span>
              <div>
                <h1
                  className={`font-semibold tracking-[-0.02em] text-white ${compact ? "text-[19px]" : "text-[30px]"}`}
                >
                  Che device stai cercando?
                </h1>
                <p
                  className={`mt-1.5 text-[var(--muted)] ${compact ? "text-[13px]" : "text-[15px]"}`}
                >
                  Confronto prezzi, specifiche e guide di ComparaSvapo. Se serve un umano, apro un
                  ticket.
                </p>
              </div>
              <div className="flex w-full flex-col gap-2">
                {suggestions.map((s, i) => (
                  <button
                    key={s}
                    onClick={() => submit(s)}
                    style={{ animationDelay: `${i * 45}ms` }}
                    className="rise-in group flex items-center justify-between gap-3 rounded-[12px] border border-[var(--line)] bg-[var(--surface)] px-3.5 py-3 text-left text-[13.5px] text-[var(--text)] transition-colors hover:border-[rgba(109,94,248,0.45)] hover:bg-[var(--surface-2)]"
                  >
                    <span className="line-clamp-2">{s}</span>
                    <ArrowUp className="size-3.5 shrink-0 rotate-45 text-[var(--muted)] transition-colors group-hover:text-[#8b9dff]" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {messages.map((message) => {
                const parts = (message.parts ?? []) as Part[];
                if (message.role === "user") {
                  const text = parts
                    .filter((p) => p.type === "text")
                    .map((p) => p.text)
                    .join("\n");
                  return (
                    <div key={message.id} className="rise-in flex justify-end">
                      <div className="max-w-[85%] rounded-[20px] rounded-br-[6px] bg-[var(--surface-2)] px-4 py-2.5 text-[14.5px] leading-relaxed text-white">
                        {text}
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={message.id} className="rise-in flex flex-col gap-2.5">
                    <div className="flex items-center gap-2">
                      <span className="grad-accent flex size-6 items-center justify-center rounded-lg">
                        <Sparkles className="size-3 text-white" />
                      </span>
                      <span className="label-xs">ComparaSvapo AI</span>
                    </div>
                    {parts.map((part, idx) => {
                      if (part.type === "text" && part.text)
                        return <Markdown key={idx} text={part.text} />;
                      if (part.type.startsWith("tool-"))
                        return <ToolCard key={idx} part={part} />;
                      return null;
                    })}
                    {status === "ready" ? (
                      <div className="flex items-center gap-1 pt-0.5">
                        <button
                          onClick={() => rate(message.id, "up")}
                          aria-label="Risposta utile"
                          className={`rounded-md p-1.5 transition-colors hover:bg-white/[0.06] ${ratings[message.id] === "up" ? "text-[#8b9dff]" : "text-[var(--muted)]"}`}
                        >
                          <ThumbsUp className="size-3.5" />
                        </button>
                        <button
                          onClick={() => rate(message.id, "down")}
                          aria-label="Risposta da migliorare"
                          className={`rounded-md p-1.5 transition-colors hover:bg-white/[0.06] ${ratings[message.id] === "down" ? "text-[var(--color-danger,#ff4d5e)]" : "text-[var(--muted)]"}`}
                        >
                          <ThumbsDown className="size-3.5" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
              {busy ? (
                <div className="flex items-center gap-2 text-[13px] text-[var(--muted)]">
                  <span className="dot-pulse flex items-center gap-1">
                    <span className="grad-accent size-1.5 rounded-full" />
                    <span className="grad-accent size-1.5 rounded-full" />
                    <span className="grad-accent size-1.5 rounded-full" />
                  </span>
                  sto consultando il catalogo
                </div>
              ) : null}
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div
        className={`border-t border-[var(--line)] bg-[var(--bg)]/80 backdrop-blur ${compact ? "p-3" : "px-5 py-4"}`}
      >
        <div className={compact ? "" : "mx-auto w-full max-w-[820px]"}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(input);
            }}
            className="flex items-end gap-2 rounded-[14px] border border-[var(--line)] bg-[var(--surface)] p-2 transition-colors focus-within:border-[rgba(109,94,248,0.55)]"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit(input);
                }
              }}
              rows={1}
              aria-label="Scrivi un messaggio"
              placeholder="Chiedi di un device, un prezzo, una guida…"
              className="max-h-32 min-h-[38px] flex-1 resize-none bg-transparent px-2 py-2 text-[14.5px] text-white outline-none placeholder:text-[var(--muted)]"
            />
            {messages.length > 0 ? (
              <button
                type="button"
                onClick={reset}
                aria-label="Nuova conversazione"
                className="mb-0.5 rounded-[10px] border border-[var(--line)] p-2 text-[var(--muted)] transition-colors hover:bg-white/[0.05] hover:text-white"
              >
                <RotateCcw className="size-4" />
              </button>
            ) : null}
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Invia"
              className="grad-accent mb-0.5 flex size-9 items-center justify-center rounded-[10px] text-white transition-opacity disabled:opacity-35"
            >
              <ArrowUp className="size-4" />
            </button>
          </form>
          <p className="mt-2 text-center text-[10.5px] text-[var(--muted)]">
            Prezzi e disponibilità dagli store partner, verifica sempre sul negozio. Vietato ai
            minori di 18 anni.
          </p>
        </div>
      </div>
    </div>
  );
}
