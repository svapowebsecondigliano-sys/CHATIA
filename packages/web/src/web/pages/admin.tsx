import { useState } from "react";
import {
  BookOpen,
  HelpCircle,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  MessagesSquare,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { getAdminPassword, setAdminPassword } from "../lib/api";
import {
  useAdminConversations,
  useAdminMutations,
  useAdminStats,
  useAdminTickets,
  useConversationMessages,
  useFaqList,
  useKbList,
} from "../queries/admin";

type Section = "dashboard" | "conversazioni" | "ticket" | "kb" | "faq";

const NAV: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "conversazioni", label: "Conversazioni", icon: MessagesSquare },
  { id: "ticket", label: "Ticket", icon: LifeBuoy },
  { id: "kb", label: "Knowledge base", icon: BookOpen },
  { id: "faq", label: "FAQ", icon: HelpCircle },
];

const fmtDate = (value: unknown) => {
  if (!value) return "—";
  const d = new Date(value as string);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
};

const card = "rounded-[16px] border border-[var(--line)] bg-[var(--surface)]";
const input =
  "w-full rounded-[10px] border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-[13.5px] text-white outline-none transition-colors focus:border-[rgba(109,94,248,0.55)] placeholder:text-[var(--muted)]";
const btn =
  "rounded-[10px] border border-[var(--line)] px-3 py-2 text-[12.5px] font-medium text-[var(--text)] transition-colors hover:bg-white/[0.06]";
const btnPrimary =
  "grad-accent rounded-[10px] px-3.5 py-2 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40";

/* ---------------------------------------------------------------- gate */

function Gate({ onDone }: { onDone: () => void }) {
  const { login } = useAdminMutations();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    login.mutate(
      { password },
      {
        onSuccess: () => {
          setAdminPassword(password);
          onDone();
        },
        onError: () => setError("Password errata."),
      },
    );
  };

  return (
    <div className="app-shell flex min-h-dvh items-center justify-center px-5">
      <form onSubmit={submit} className={`rise-in w-full max-w-[340px] p-6 ${card}`}>
        <span className="grad-accent glow-accent mb-4 flex size-10 items-center justify-center rounded-[12px]">
          <Lock className="size-4 text-white" />
        </span>
        <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-white">Admin</h1>
        <p className="mt-1 mb-4 text-[13px] text-[var(--muted)]">
          Pannello di controllo di ComparaSvapo AI.
        </p>
        <input
          type="password"
          aria-label="Password admin"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className={input}
        />
        {error ? <p className="mt-2 text-[12px] text-[#FF4D5E]">{error}</p> : null}
        <button type="submit" disabled={login.isPending || !password} className={`mt-4 w-full ${btnPrimary}`}>
          {login.isPending ? "Verifico…" : "Entra"}
        </button>
      </form>
    </div>
  );
}

/* ----------------------------------------------------------- dashboard */

function Kpi({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className={`p-4 ${card}`}>
      <p className="label-xs">{label}</p>
      <p className="mt-2 text-[26px] font-bold tabular-nums tracking-[-0.02em] text-white">{value}</p>
      {hint ? <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">{hint}</p> : null}
    </div>
  );
}

function Dashboard() {
  const { data, isLoading } = useAdminStats(true);
  if (isLoading || !data) return <p className="text-[13px] text-[var(--muted)]">Carico…</p>;

  const maxTool = Math.max(1, ...data.topTools.map((t) => Number(t.n)));

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Conversazioni" value={data.conversations} />
        <Kpi label="Messaggi" value={data.messages} />
        <Kpi label="Ticket aperti" value={data.openTickets} hint={`${data.totalTickets} totali`} />
        <Kpi label="Feedback negativi" value={data.negativeFeedback} hint="risposte da migliorare" />
        <Kpi label="Articoli KB" value={data.kbArticles} />
        <Kpi label="FAQ" value={data.faqs} />
        <Kpi
          label="Catalogo"
          value={data.catalog.products}
          hint={`${data.catalog.brands} brand · ${data.catalog.connected ? "DB collegato" : "dati demo"}`}
        />
        <Kpi label="Articoli blog" value={data.catalog.articles} />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className={`p-4 ${card}`}>
          <p className="label-xs">Tool più usati · 7 giorni</p>
          <div className="mt-3 flex flex-col gap-2.5">
            {data.topTools.length === 0 ? (
              <p className="text-[13px] text-[var(--muted)]">Nessuna esecuzione registrata.</p>
            ) : (
              data.topTools.map((t) => (
                <div key={t.tool} className="flex items-center gap-3">
                  <span className="w-[150px] shrink-0 truncate text-[12.5px] text-[var(--text)]">
                    {t.tool}
                  </span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
                    <span
                      className="grad-accent block h-full rounded-full"
                      style={{ width: `${(Number(t.n) / maxTool) * 100}%` }}
                    />
                  </span>
                  <span className="w-8 shrink-0 text-right text-[12.5px] tabular-nums text-[var(--muted)]">
                    {t.n}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className={`p-4 ${card}`}>
          <p className="label-xs">Ricerche a zero risultati</p>
          <p className="mt-1 text-[11.5px] text-[var(--muted)]">
            Buchi nella knowledge base o nel catalogo: contenuti da aggiungere.
          </p>
          <div className="mt-3 flex flex-col gap-2">
            {data.emptyResults.length === 0 ? (
              <p className="text-[13px] text-[var(--muted)]">Nessuna, tutto coperto.</p>
            ) : (
              data.emptyResults.map((e, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-3 rounded-[10px] bg-[var(--surface-2)] px-3 py-2"
                >
                  <span className="truncate text-[12.5px] text-white">{e.query || "—"}</span>
                  <span className="label-xs shrink-0">{e.tool}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------- conversazioni */

function Conversations() {
  const { data, isLoading } = useAdminConversations(true);
  const [open, setOpen] = useState<string | null>(null);
  const detail = useConversationMessages(open);
  const { deleteConversation } = useAdminMutations();

  if (isLoading) return <p className="text-[13px] text-[var(--muted)]">Carico…</p>;
  const rows = data ?? [];

  return (
    <div className="flex flex-col gap-3">
      <div className={`overflow-hidden ${card}`}>
        {rows.length === 0 ? (
          <p className="p-4 text-[13px] text-[var(--muted)]">Nessuna conversazione.</p>
        ) : (
          rows.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3 last:border-0"
            >
              <button onClick={() => setOpen(c.id)} className="min-w-0 flex-1 text-left">
                <p className="truncate text-[13.5px] font-medium text-white">{c.title}</p>
                <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">
                  {c.channel} · {c.messageCount} messaggi · {fmtDate(c.updatedAt)}
                </p>
              </button>
              <button
                onClick={() => deleteConversation.mutate({ id: c.id })}
                aria-label="Elimina"
                className="rounded-md p-2 text-[var(--muted)] transition-colors hover:bg-white/[0.06] hover:text-[#FF4D5E]"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {open ? (
        <div className="fixed inset-0 z-40 flex justify-end">
          <button
            type="button"
            aria-label="Chiudi dettaglio"
            onClick={() => setOpen(null)}
            className="absolute inset-0 h-full w-full cursor-default bg-black/60"
          />
          <div
            aria-label="Dettaglio conversazione"
            className="rise-in relative flex h-full w-full max-w-[520px] flex-col border-l border-[var(--line)] bg-[var(--bg)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
              <p className="label-xs">Dettaglio conversazione</p>
              <button onClick={() => setOpen(null)} className="rounded-md p-1.5 text-[var(--muted)] hover:bg-white/[0.06]">
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="flex flex-col gap-3">
                {(detail.data?.messages ?? []).map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-[14px] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      m.role === "user"
                        ? "ml-auto max-w-[85%] bg-[var(--surface-2)] text-white"
                        : `max-w-[92%] ${card} text-[var(--text)]`
                    }`}
                  >
                    <p className="label-xs mb-1">
                      {m.role === "user" ? "Utente" : "AI"}
                      {m.feedback ? ` · ${m.feedback === "up" ? "positivo" : "negativo"}` : ""}
                    </p>
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  </div>
                ))}
              </div>
              {(detail.data?.toolEvents ?? []).length > 0 ? (
                <div className="mt-5">
                  <p className="label-xs">Tool eseguiti</p>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {(detail.data?.toolEvents ?? []).map((e) => (
                      <div
                        key={e.id}
                        className="flex items-center justify-between gap-3 rounded-[10px] bg-[var(--surface-2)] px-3 py-2 text-[12px]"
                      >
                        <span className="truncate text-white">
                          {e.tool}
                          {e.query ? ` · ${e.query}` : ""}
                        </span>
                        <span className="shrink-0 tabular-nums text-[var(--muted)]">
                          {e.resultCount} ris · {e.durationMs}ms
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------- ticket */

const STATUS = ["aperto", "in_lavorazione", "risolto", "chiuso"] as const;
const PRIORITY = ["bassa", "media", "alta"] as const;

function Tickets() {
  const { data, isLoading } = useAdminTickets(true);
  const { updateTicket } = useAdminMutations();
  const [note, setNote] = useState<Record<number, string>>({});

  if (isLoading) return <p className="text-[13px] text-[var(--muted)]">Carico…</p>;
  const rows = data ?? [];
  if (rows.length === 0)
    return <p className={`p-4 text-[13px] text-[var(--muted)] ${card}`}>Nessun ticket aperto.</p>;

  return (
    <div className="flex flex-col gap-3">
      {rows.map((t) => (
        <div key={t.id} className={`p-4 ${card}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white">
              {t.code}
            </span>
            <span className="label-xs">{t.category}</span>
            {t.priority === "alta" ? (
              <span className="rounded-full border border-[rgba(255,77,94,0.4)] px-2 py-0.5 text-[11px] text-[#FF4D5E]">
                priorità alta
              </span>
            ) : null}
            <span className="ml-auto text-[11.5px] text-[var(--muted)]">{fmtDate(t.createdAt)}</span>
          </div>
          <p className="mt-2.5 text-[14px] font-semibold text-white">{t.subject}</p>
          <p className="mt-1 text-[13px] leading-relaxed whitespace-pre-wrap text-[var(--text)]">
            {t.message}
          </p>
          <p className="mt-2 text-[12px] text-[var(--muted)]">
            {t.name} · {t.email}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select
              value={t.status}
              aria-label="Stato ticket"
              onChange={(e) => updateTicket.mutate({ id: t.id, status: e.target.value as (typeof STATUS)[number] })}
              className={`${input} w-auto`}
            >
              {STATUS.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>
            <select
              value={t.priority}
              aria-label="Priorità ticket"
              onChange={(e) =>
                updateTicket.mutate({ id: t.id, priority: e.target.value as (typeof PRIORITY)[number] })
              }
              className={`${input} w-auto`}
            >
              {PRIORITY.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              value={note[t.id] ?? t.internalNote ?? ""}
              onChange={(e) => setNote((n) => ({ ...n, [t.id]: e.target.value }))}
              aria-label="Nota interna" placeholder="Nota interna"
              className={`${input} flex-1 min-w-[180px]`}
            />
            <button
              onClick={() => updateTicket.mutate({ id: t.id, internalNote: note[t.id] ?? "" })}
              className={btn}
            >
              Salva nota
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------ knowledge base */

function KnowledgeBase() {
  const { data, isLoading } = useKbList(true);
  const { kbUpsert, kbDelete } = useAdminMutations();
  const [draft, setDraft] = useState<{
    id?: number;
    title: string;
    content: string;
    category: string;
    keywords: string;
  } | null>(null);

  const save = () => {
    if (!draft) return;
    kbUpsert.mutate(
      {
        id: draft.id,
        title: draft.title,
        content: draft.content,
        category: draft.category || "generale",
        keywords: draft.keywords,
        published: true,
      },
      { onSuccess: () => setDraft(null) },
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-[12.5px] text-[var(--muted)]">
          Testi che l'AI cita quando risponde su spedizioni, resi, partner, normativa.
        </p>
        <button
          onClick={() => setDraft({ title: "", content: "", category: "generale", keywords: "" })}
          className={`flex items-center gap-1.5 ${btnPrimary}`}
        >
          <Plus className="size-3.5" /> Nuovo articolo
        </button>
      </div>

      {draft ? (
        <div className={`flex flex-col gap-2.5 p-4 ${card}`}>
          <input
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            aria-label="Titolo articolo" placeholder="Titolo"
            className={input}
          />
          <div className="flex gap-2.5">
            <input
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              aria-label="Categoria" placeholder="Categoria"
              className={input}
            />
            <input
              value={draft.keywords}
              onChange={(e) => setDraft({ ...draft, keywords: e.target.value })}
              aria-label="Parole chiave" placeholder="Parole chiave separate da virgola"
              className={input}
            />
          </div>
          <textarea
            value={draft.content}
            onChange={(e) => setDraft({ ...draft, content: e.target.value })}
            rows={7}
            aria-label="Contenuto" placeholder="Contenuto"
            className={`${input} resize-y leading-relaxed`}
          />
          <div className="flex gap-2">
            <button onClick={save} disabled={kbUpsert.isPending} className={btnPrimary}>
              {kbUpsert.isPending ? "Salvo…" : "Salva"}
            </button>
            <button onClick={() => setDraft(null)} className={btn}>
              Annulla
            </button>
          </div>
        </div>
      ) : null}

      {isLoading ? (
        <p className="text-[13px] text-[var(--muted)]">Carico…</p>
      ) : (
        <div className={`overflow-hidden ${card}`}>
          {(data ?? []).map((a) => (
            <div
              key={a.id}
              className="flex items-start gap-3 border-b border-[var(--line)] px-4 py-3 last:border-0"
            >
              <button
                onClick={() =>
                  setDraft({
                    id: a.id,
                    title: a.title,
                    content: a.content,
                    category: a.category,
                    keywords: a.keywords,
                  })
                }
                className="min-w-0 flex-1 text-left"
              >
                <p className="truncate text-[13.5px] font-medium text-white">{a.title}</p>
                <p className="mt-0.5 line-clamp-1 text-[11.5px] text-[var(--muted)]">
                  {a.category} · {a.hits} citazioni · {a.keywords}
                </p>
              </button>
              <button
                onClick={() => kbDelete.mutate({ id: a.id })}
                aria-label="Elimina"
                className="rounded-md p-2 text-[var(--muted)] transition-colors hover:bg-white/[0.06] hover:text-[#FF4D5E]"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- faq */

function Faqs() {
  const { data, isLoading } = useFaqList(true);
  const { faqUpsert, faqDelete } = useAdminMutations();
  const [draft, setDraft] = useState<{
    id?: number;
    question: string;
    answer: string;
    category: string;
    position: number;
  } | null>(null);

  const save = () => {
    if (!draft) return;
    faqUpsert.mutate(
      {
        id: draft.id,
        question: draft.question,
        answer: draft.answer,
        category: draft.category || "generale",
        position: draft.position,
        published: true,
      },
      { onSuccess: () => setDraft(null) },
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-[12.5px] text-[var(--muted)]">
          Le prime FAQ per numero di citazioni diventano i suggerimenti in chat.
        </p>
        <button
          onClick={() => setDraft({ question: "", answer: "", category: "generale", position: 0 })}
          className={`flex items-center gap-1.5 ${btnPrimary}`}
        >
          <Plus className="size-3.5" /> Nuova FAQ
        </button>
      </div>

      {draft ? (
        <div className={`flex flex-col gap-2.5 p-4 ${card}`}>
          <input
            value={draft.question}
            onChange={(e) => setDraft({ ...draft, question: e.target.value })}
            aria-label="Domanda" placeholder="Domanda"
            className={input}
          />
          <textarea
            value={draft.answer}
            onChange={(e) => setDraft({ ...draft, answer: e.target.value })}
            rows={4}
            aria-label="Risposta" placeholder="Risposta"
            className={`${input} resize-y leading-relaxed`}
          />
          <div className="flex gap-2.5">
            <input
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              aria-label="Categoria" placeholder="Categoria"
              className={input}
            />
            <input
              type="number"
              value={draft.position}
              onChange={(e) => setDraft({ ...draft, position: Number(e.target.value) })}
              aria-label="Ordine" placeholder="Ordine"
              className={`${input} w-28`}
            />
          </div>
          <div className="flex gap-2">
            <button onClick={save} disabled={faqUpsert.isPending} className={btnPrimary}>
              {faqUpsert.isPending ? "Salvo…" : "Salva"}
            </button>
            <button onClick={() => setDraft(null)} className={btn}>
              Annulla
            </button>
          </div>
        </div>
      ) : null}

      {isLoading ? (
        <p className="text-[13px] text-[var(--muted)]">Carico…</p>
      ) : (
        <div className={`overflow-hidden ${card}`}>
          {(data ?? []).map((f) => (
            <div
              key={f.id}
              className="flex items-start gap-3 border-b border-[var(--line)] px-4 py-3 last:border-0"
            >
              <button
                onClick={() =>
                  setDraft({
                    id: f.id,
                    question: f.question,
                    answer: f.answer,
                    category: f.category,
                    position: f.position,
                  })
                }
                className="min-w-0 flex-1 text-left"
              >
                <p className="truncate text-[13.5px] font-medium text-white">{f.question}</p>
                <p className="mt-0.5 line-clamp-1 text-[11.5px] text-[var(--muted)]">{f.answer}</p>
              </button>
              <button
                onClick={() => faqDelete.mutate({ id: f.id })}
                aria-label="Elimina"
                className="rounded-md p-2 text-[var(--muted)] transition-colors hover:bg-white/[0.06] hover:text-[#FF4D5E]"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- page */

export default function Admin() {
  const [authed, setAuthed] = useState(() => Boolean(getAdminPassword()));
  const [section, setSection] = useState<Section>("dashboard");

  if (!authed) return <Gate onDone={() => setAuthed(true)} />;

  return (
    <div className="app-shell flex min-h-dvh">
      <aside className="hidden w-[240px] shrink-0 flex-col border-r border-[var(--line)] bg-[var(--surface)] p-4 md:flex">
        <div className="flex items-center gap-2.5 px-1 pb-5">
          <span className="grad-accent size-7 rounded-[9px]" />
          <div>
            <p className="text-[13.5px] leading-tight font-semibold text-white">ComparaSvapo AI</p>
            <p className="label-xs">admin</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => setSection(n.id)}
              className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] transition-colors ${
                section === n.id
                  ? "bg-[var(--surface-2)] font-medium text-white"
                  : "text-[var(--muted)] hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <n.icon className="size-4" />
              {n.label}
            </button>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-1 pt-4">
          <a href="/" className="rounded-[10px] px-3 py-2 text-[12.5px] text-[var(--muted)] hover:text-white">
            Vai alla chat
          </a>
          <button
            onClick={() => {
              setAdminPassword("");
              setAuthed(false);
            }}
            className="rounded-[10px] px-3 py-2 text-left text-[12.5px] text-[var(--muted)] hover:text-white"
          >
            Esci
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-5 py-6 md:px-8">
        <div className="mx-auto w-full max-w-[1080px]">
          <div className="mb-5 flex items-center gap-2 md:hidden">
            {NAV.map((n) => (
              <button
                key={n.id}
                onClick={() => setSection(n.id)}
                className={`rounded-full px-3 py-1.5 text-[12px] ${
                  section === n.id ? "grad-accent text-white" : "bg-[var(--surface)] text-[var(--muted)]"
                }`}
              >
                {n.label}
              </button>
            ))}
          </div>
          <h1 className="mb-5 text-[22px] font-semibold tracking-[-0.02em] text-white capitalize">
            {NAV.find((n) => n.id === section)?.label}
          </h1>
          {section === "dashboard" ? <Dashboard /> : null}
          {section === "conversazioni" ? <Conversations /> : null}
          {section === "ticket" ? <Tickets /> : null}
          {section === "kb" ? <KnowledgeBase /> : null}
          {section === "faq" ? <Faqs /> : null}
        </div>
      </main>
    </div>
  );
}
