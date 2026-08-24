import {
  BookOpen,
  Columns3,
  FileText,
  LifeBuoy,
  Package,
  Search,
  type LucideIcon,
} from "lucide-react";

const TOOL_META: Record<string, { label: string; icon: LucideIcon }> = {
  searchKnowledgeBase: { label: "Knowledge base", icon: BookOpen },
  searchProducts: { label: "Ricerca prodotti", icon: Search },
  getProduct: { label: "Scheda prodotto", icon: Package },
  compareProducts: { label: "Confronto", icon: Columns3 },
  searchArticles: { label: "Articoli blog", icon: FileText },
  createTicket: { label: "Ticket assistenza", icon: LifeBuoy },
};

export function toolLabel(name: string) {
  return TOOL_META[name]?.label ?? name;
}

interface ToolPart {
  type: string;
  state?: string;
  input?: unknown;
  output?: unknown;
}

interface StorePrice {
  store: string;
  price: number | null;
  partner?: boolean;
}

interface ProductLike {
  slug: string;
  brand: string;
  model: string;
  category?: string;
  priceFrom?: number | null;
  batteryMah?: number | null;
  power?: string | null;
  tankMl?: number | null;
  coils?: string | null;
  stores?: StorePrice[];
  bestPrice?: StorePrice | null;
  pros?: string[];
  cons?: string[];
  url?: string;
}

interface ArticleLike {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  url: string;
}

const euro = (n?: number | null) =>
  n === null || n === undefined ? null : `€ ${n.toFixed(2).replace(".", ",")}`;

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-[var(--line)] bg-white/[0.03] px-2 py-[3px] text-[11px] text-[var(--muted)]">
      {children}
    </span>
  );
}

function ProductRow({ product }: { product: ProductLike }) {
  const best =
    product.bestPrice ??
    product.stores?.filter((s) => s.price !== null).sort((a, b) => a.price! - b.price!)[0] ??
    null;
  const partner = product.stores?.find((s) => s.partner);

  return (
    <a
      href={product.url ?? `https://www.comparasvapo.it/prodotto/${product.slug}`}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col gap-2 rounded-[12px] border border-[var(--line)] bg-white/[0.02] p-3 transition-colors hover:border-[rgba(109,94,248,0.45)] hover:bg-white/[0.04]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="label-xs">{product.brand}</div>
          <div className="truncate text-[14px] font-semibold text-white">{product.model}</div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-[15px] font-semibold text-[#8b9dff]">
            {euro(product.priceFrom ?? best?.price) ?? "su richiesta"}
          </div>
          {best?.store ? (
            <div className="text-[10px] text-[var(--muted)]">min. {best.store}</div>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {product.category ? <Chip>{product.category}</Chip> : null}
        {product.batteryMah ? <Chip>{product.batteryMah} mAh</Chip> : null}
        {product.power ? <Chip>{product.power}</Chip> : null}
        {product.tankMl ? <Chip>{product.tankMl} ml</Chip> : null}
      </div>
      {partner ? (
        <div className="text-[11px] text-[#8b9dff]">
          Partner SvapoWeb Shop — prezzo su WhatsApp
        </div>
      ) : null}
    </a>
  );
}

function CardShell({
  name,
  count,
  children,
}: {
  name: string;
  count?: number;
  children?: React.ReactNode;
}) {
  const meta = TOOL_META[name];
  const Icon = meta?.icon ?? Search;
  return (
    <div className="rise-in rounded-[var(--radius-card,16px)] border border-[var(--line)] bg-[var(--surface)] p-3">
      <div className="mb-2.5 flex items-center gap-2">
        <span className="grad-accent flex size-5 items-center justify-center rounded-md">
          <Icon className="size-3 text-white" />
        </span>
        <span className="label-xs">{meta?.label ?? name}</span>
        {count !== undefined ? (
          <span className="ml-auto text-[11px] text-[var(--muted)]">{count} risultati</span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

export function ToolCard({ part }: { part: ToolPart }) {
  const name = part.type.replace(/^tool-/, "");
  const output = part.output as Record<string, unknown> | undefined;

  if (part.state !== "output-available" || !output) {
    return (
      <CardShell name={name}>
        <div className="flex items-center gap-2 text-[13px] text-[var(--muted)]">
          <span className="dot-pulse flex items-center gap-1">
            <span className="grad-accent size-1.5 rounded-full" />
            <span className="grad-accent size-1.5 rounded-full" />
            <span className="grad-accent size-1.5 rounded-full" />
          </span>
          In esecuzione
        </div>
      </CardShell>
    );
  }

  if (name === "searchProducts" || name === "compareProducts") {
    const products = (output.products ?? []) as ProductLike[];
    return (
      <CardShell name={name} count={products.length}>
        <div className="grid gap-2 sm:grid-cols-2">
          {products.map((p) => (
            <ProductRow key={p.slug} product={p} />
          ))}
        </div>
      </CardShell>
    );
  }

  if (name === "getProduct") {
    const product = output.product as ProductLike | undefined;
    if (!product)
      return (
        <CardShell name={name} count={0}>
          <div className="text-[13px] text-[var(--muted)]">Nessuna scheda trovata.</div>
        </CardShell>
      );
    return (
      <CardShell name={name} count={1}>
        <ProductRow product={product} />
      </CardShell>
    );
  }

  if (name === "searchArticles") {
    const articles = (output.articles ?? []) as ArticleLike[];
    return (
      <CardShell name={name} count={articles.length}>
        <div className="flex flex-col gap-2">
          {articles.map((a) => (
            <a
              key={a.slug}
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-[12px] border border-[var(--line)] bg-white/[0.02] p-3 transition-colors hover:border-[rgba(109,94,248,0.45)] hover:bg-white/[0.04]"
            >
              <div className="label-xs">{a.category}</div>
              <div className="text-[13.5px] font-medium text-white">{a.title}</div>
              <div className="mt-1 line-clamp-2 text-[12.5px] text-[var(--muted)]">{a.excerpt}</div>
            </a>
          ))}
        </div>
      </CardShell>
    );
  }

  if (name === "searchKnowledgeBase") {
    const articles = (output.articles ?? []) as { title: string; category: string }[];
    const faqs = (output.faqs ?? []) as { question: string }[];
    return (
      <CardShell name={name} count={(output.count as number) ?? 0}>
        <div className="flex flex-wrap gap-1.5">
          {articles.map((a) => (
            <Chip key={a.title}>{a.title}</Chip>
          ))}
          {faqs.map((f) => (
            <Chip key={f.question}>FAQ · {f.question.slice(0, 42)}</Chip>
          ))}
          {!articles.length && !faqs.length ? <Chip>nessuna corrispondenza</Chip> : null}
        </div>
      </CardShell>
    );
  }

  if (name === "createTicket") {
    return (
      <CardShell name={name}>
        <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[rgba(109,94,248,0.35)] bg-[rgba(109,94,248,0.08)] p-3">
          <div>
            <div className="text-[13px] font-semibold text-white">
              Ticket {String(output.code ?? "")}
            </div>
            <div className="text-[12px] text-[var(--muted)]">
              Stato: {String(output.status ?? "aperto")} — risposta via email
            </div>
          </div>
          <LifeBuoy className="size-4 text-[#8b9dff]" />
        </div>
      </CardShell>
    );
  }

  return <CardShell name={name} />;
}
