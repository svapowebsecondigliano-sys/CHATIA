import { Sparkles, X } from "lucide-react";
import { ChatView } from "../components/chat/chat-view";

/** Schermata caricata dentro l'iframe del widget embeddabile. */
function Widget() {
  const close = () => {
    window.parent?.postMessage({ type: "comparasvapo-widget:close" }, "*");
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[var(--bg)]">
      <header className="grad-accent flex items-center gap-2.5 px-3.5 py-3">
        <span className="flex size-7 items-center justify-center rounded-[9px] bg-white/15">
          <Sparkles className="size-3.5 text-white" />
        </span>
        <div className="min-w-0 leading-tight">
          <div className="text-[13.5px] font-semibold text-white">ComparaSvapo AI</div>
          <div className="text-[10.5px] text-white/70">Confronto prezzi e consigli, in tempo reale</div>
        </div>
        <button
          onClick={close}
          aria-label="Chiudi"
          className="ml-auto rounded-md p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
        >
          <X className="size-4" />
        </button>
      </header>
      <div className="min-h-0 flex-1">
        <ChatView channel="widget" compact />
      </div>
    </div>
  );
}

export default Widget;
