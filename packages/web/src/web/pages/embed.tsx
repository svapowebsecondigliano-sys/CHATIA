import { ArrowLeft, Check, Copy } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { ChatView } from "../components/chat/chat-view";

function Snippet({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-[12px] border border-[var(--line)] bg-[var(--surface)] p-4 text-[12.5px] leading-relaxed text-[#c9cede]">
        <code>{code}</code>
      </pre>
      <button
        onClick={() => {
          navigator.clipboard?.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }}
        className="absolute right-2.5 top-2.5 flex items-center gap-1.5 rounded-[9px] border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1.5 text-[11.5px] text-[var(--muted)] transition-colors hover:text-white"
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        {copied ? "Copiato" : "Copia"}
      </button>
    </div>
  );
}

const PROD_ORIGIN = "https://ai.comparasvapo.it";

function Embed() {
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  const scriptSnippet = `<script
  src="${PROD_ORIGIN}/widget.js"
  data-comparasvapo-ai
  data-position="left"
  data-label="Assistente AI"
  defer
></script>`;

  const testSnippet = `<script
  src="${origin}/widget.js"
  data-comparasvapo-ai
  data-position="left"
  data-label="Assistente AI"
  defer
></script>`;

  const iframeSnippet = `<iframe
  src="${PROD_ORIGIN}/widget"
  title="ComparaSvapo AI"
  style="width:380px;height:620px;border:0;border-radius:20px;overflow:hidden"
  allow="clipboard-write"
></iframe>`;

  return (
    <div className="app-shell min-h-dvh">
      <header className="border-b border-[var(--line)] bg-[var(--bg)]/70 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1100px] items-center gap-3 px-6 py-4">
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-[10px] border border-[var(--line)] px-2.5 py-1.5 text-[12px] text-[var(--muted)] transition-colors hover:bg-white/[0.05] hover:text-white"
          >
            <ArrowLeft className="size-3.5" /> Chat
          </Link>
          <div className="text-[14px] font-semibold text-white">
            Widget <span className="grad-text">embeddabile</span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1100px] gap-10 px-6 py-10 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="flex flex-col gap-8">
          <div>
            <div className="label-xs">Installazione su comparasvapo.it</div>
            <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.02em] text-white">
              Una riga di script, il launcher in basso a sinistra
            </h1>
            <p className="mt-2 max-w-[60ch] text-[14.5px] leading-relaxed text-[var(--muted)]">
              Lo script inietta il launcher e apre il widget in un iframe isolato: nessun conflitto
              di CSS con la SPA o con il blog Next.js. Incollalo prima di{" "}
              <code className="rounded bg-white/[0.06] px-1">{"</body>"}</code> in ogni shell HTML
              del sito. Posizione a sinistra per non coprire la CTA WhatsApp di SvapoWeb.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <div className="label-xs">1 · Script loader per la produzione</div>
            <Snippet code={scriptSnippet} />
            <p className="text-[13px] text-[var(--muted)]">
              Richiede che questa app sia pubblicata su{" "}
              <span className="text-white">ai.comparasvapo.it</span>. Per provarlo prima del deploy
              usa questo, che punta all'anteprima corrente:
            </p>
            <Snippet code={testSnippet} />
            <ul className="flex flex-col gap-1.5 text-[13px] text-[var(--muted)]">
              <li>
                <span className="text-white">data-position</span> — left (consigliato su
                ComparaSvapo) o right
              </li>
              <li>
                <span className="text-white">data-label</span> — testo del launcher
              </li>
              <li>
                <span className="text-white">data-comparasvapo-ai</span> — attributo obbligatorio,
                marca lo script; l'origine viene dedotta da src
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <div className="label-xs">2 · Iframe fisso (dentro una pagina)</div>
            <Snippet code={iframeSnippet} />
          </div>

          <div className="rounded-[var(--radius-card,16px)] border border-[var(--line)] bg-[var(--surface)] p-4">
            <div className="label-xs">Note tecniche</div>
            <ul className="mt-2 flex flex-col gap-1.5 text-[13px] leading-relaxed text-[var(--muted)]">
              <li>Le conversazioni del widget sono taggate con canale “widget” nell'admin.</li>
              <li>
                Il catalogo viene letto in sola lettura dal DB Turso di ComparaSvapo: nessuna
                scrittura sui dati del sito.
              </li>
              <li>Il widget chiude l'iframe via postMessage, senza ricaricare la pagina host.</li>
              <li>
                Da console:{" "}
                <code className="rounded bg-white/[0.06] px-1">ComparaSvapoAI.open()</code>,{" "}
                <code className="rounded bg-white/[0.06] px-1">.close()</code>,{" "}
                <code className="rounded bg-white/[0.06] px-1">.toggle()</code> — utile per aprirlo
                da un bottone del sito.
              </li>
            </ul>
          </div>
        </div>

        <div className="lg:sticky lg:top-24">
          <div className="label-xs mb-3">Anteprima live</div>
          <div className="h-[620px] w-full max-w-[380px] overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--bg)] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]">
            <div className="grad-accent px-3.5 py-3 text-[13.5px] font-semibold text-white">
              ComparaSvapo AI
            </div>
            <div className="h-[calc(620px-46px)]">
              <ChatView channel="widget" compact />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Embed;
