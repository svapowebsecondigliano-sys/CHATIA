import { Code2, Database, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { ChatView } from "../components/chat/chat-view";
import { useChatStatus } from "../queries/chat";

function Index() {
  const status = useChatStatus();
  const catalog = status.data?.catalog;

  return (
    <div className="app-shell flex h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-[var(--bg)]/70 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[820px] items-center gap-3 px-5 py-3.5">
          <span className="grad-accent flex size-8 items-center justify-center rounded-[10px]">
            <Sparkles className="size-4 text-white" />
          </span>
          <div className="min-w-0">
            <div className="text-[14.5px] font-semibold tracking-[-0.01em] text-white">
              ComparaSvapo <span className="grad-text">AI</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
              <Database className="size-3" />
              {catalog
                ? `${catalog.products} device · ${catalog.brands} brand · ${catalog.articles} articoli${catalog.connected ? "" : " (demo)"}`
                : "catalogo in caricamento"}
            </div>
          </div>
          <nav className="ml-auto flex items-center gap-1">
            <Link
              href="/embed"
              className="flex items-center gap-1.5 rounded-[10px] border border-[var(--line)] px-2.5 py-1.5 text-[12px] text-[var(--muted)] transition-colors hover:bg-white/[0.05] hover:text-white"
            >
              <Code2 className="size-3.5" />
              <span className="hidden sm:inline">Widget</span>
            </Link>
            <Link
              href="/admin"
              className="flex items-center gap-1.5 rounded-[10px] border border-[var(--line)] px-2.5 py-1.5 text-[12px] text-[var(--muted)] transition-colors hover:bg-white/[0.05] hover:text-white"
            >
              <ShieldCheck className="size-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          </nav>
        </div>
      </header>
      <main className="min-h-0 flex-1">
        <ChatView channel="chat" />
      </main>
    </div>
  );
}

export default Index;
