import { cached, catalogConfigured, decodePrice, pick, readQuery } from "./client";
import { demoArticles, demoProducts } from "./demo";
import type { CatalogArticle, CatalogPrice, CatalogProduct } from "./types";

const TTL = 5 * 60 * 1000;

function toBool(v: unknown) {
  return v === 1 || v === true || v === "1" || v === "true";
}

function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function toList(v: unknown): string[] {
  if (!v) return [];
  if (Array.isArray(v)) return v.map(String);
  const s = String(v).trim();
  if (s.startsWith("[")) {
    try {
      const parsed = JSON.parse(s);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return s
    .split(/\r?\n|,/)
    .map((x) => x.trim())
    .filter(Boolean);
}

/**
 * Il DB remoto è quello di ComparaSvapo: i nomi delle colonne possono essere
 * snake_case o camelCase a seconda della tabella, quindi normalizziamo qui
 * invece di assumere uno schema rigido.
 */
function mapDevice(row: Record<string, unknown>): CatalogProduct {
  return {
    id: Number(pick(row, "id") ?? 0),
    slug: String(pick(row, "slug") ?? ""),
    brand: String(pick(row, "brand", "marca") ?? ""),
    model: String(pick(row, "model", "modello", "name") ?? ""),
    category: String(pick(row, "category", "categoria", "type") ?? "Device"),
    description: String(pick(row, "description", "descrizione") ?? ""),
    imageUrl: (pick<string>(row, "imageUrl", "image_url", "image") ?? null) as string | null,
    priceFrom: decodePrice(pick(row, "price", "fallbackPrice", "fallback_price", "price_eur")),
    batteryMah: toNum(pick(row, "batteryMah", "battery_mah", "battery")),
    powerMin: toNum(pick(row, "wattageMin", "wattage_min", "power_min")),
    powerMax: toNum(pick(row, "wattageMax", "wattage_max", "power_max")),
    tankMl: toNum(pick(row, "tankMl", "tank_ml", "podCapacity", "pod_capacity")),
    coils: (pick<string>(row, "coilCompatibility", "coil_compatibility", "coils") ?? null) as
      | string
      | null,
    display: toBool(pick(row, "display", "hasDisplay", "has_display")),
    adjustableAirflow: toBool(pick(row, "adjustableAirflow", "adjustable_airflow")),
    chargingType: (pick<string>(row, "chargingType", "charging_type") ?? null) as string | null,
    pros: toList(pick(row, "pros")),
    cons: toList(pick(row, "cons")),
    prices: [],
  };
}

function mapPrice(row: Record<string, unknown>): CatalogPrice {
  const store = String(pick(row, "storeName", "store_name", "store") ?? "Store");
  return {
    store,
    price: decodePrice(pick(row, "priceEur", "price_eur", "price")),
    url: String(pick(row, "productUrl", "product_url", "url") ?? "#"),
    partner: /svapoweb/i.test(store),
  };
}

function mapArticle(row: Record<string, unknown>): CatalogArticle {
  const slug = String(pick(row, "slug") ?? "");
  return {
    id: Number(pick(row, "id") ?? 0),
    slug,
    title: String(pick(row, "title", "titolo") ?? ""),
    excerpt: String(pick(row, "excerpt", "summary", "description") ?? ""),
    category: String(pick(row, "categoryName", "category_name", "category", "categoria") ?? "Blog"),
    tags: toList(pick(row, "tags")),
    publishedAt: (pick<string>(row, "publishedAt", "published_at", "createdAt", "created_at") ??
      null) as string | null,
    url: `https://www.comparasvapo.it/blog/${slug}`,
  };
}

async function loadProducts(): Promise<CatalogProduct[]> {
  if (!catalogConfigured()) return demoProducts;
  return cached("products", TTL, async () => {
    const devices = await readQuery<Record<string, unknown>>("SELECT * FROM devices LIMIT 2000");
    const prices = await readQuery<Record<string, unknown>>(
      "SELECT * FROM store_prices LIMIT 5000",
    ).catch(() => []);
    const byDevice = new Map<number, CatalogPrice[]>();
    for (const row of prices) {
      const deviceId = Number(pick(row, "deviceId", "device_id") ?? 0);
      const list = byDevice.get(deviceId) ?? [];
      list.push(mapPrice(row));
      byDevice.set(deviceId, list);
    }
    return devices.map((row) => {
      const product = mapDevice(row);
      const list = (byDevice.get(product.id) ?? []).sort((a, b) => {
        if (a.partner !== b.partner) return a.partner ? -1 : 1;
        return (a.price ?? Infinity) - (b.price ?? Infinity);
      });
      const cheapest = list.map((p) => p.price).filter((p): p is number => p !== null);
      return {
        ...product,
        prices: list,
        priceFrom: cheapest.length ? Math.min(...cheapest) : product.priceFrom,
      };
    });
  });
}

async function loadArticles(): Promise<CatalogArticle[]> {
  if (!catalogConfigured()) return demoArticles;
  return cached("articles", TTL, async () => {
    const rows = await readQuery<Record<string, unknown>>(
      "SELECT * FROM blog_posts WHERE status = 'published' OR status IS NULL LIMIT 500",
    ).catch(() => readQuery<Record<string, unknown>>("SELECT * FROM blog_posts LIMIT 500"));
    return rows.map(mapArticle);
  });
}

function score(haystack: string[], terms: string[]) {
  const text = haystack.join(" ").toLowerCase();
  let s = 0;
  for (const t of terms) {
    if (!t) continue;
    if (text.includes(t)) s += t.length > 3 ? 3 : 1;
  }
  return s;
}

function terms(query: string) {
  return query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s.]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

export interface SearchProductsInput {
  query?: string;
  brand?: string;
  category?: string;
  maxPrice?: number;
  minBattery?: number;
  limit?: number;
}

export async function searchProducts(input: SearchProductsInput) {
  const all = await loadProducts();
  const t = terms(input.query ?? "");
  let list = all;

  if (input.brand) list = list.filter((p) => p.brand.toLowerCase() === input.brand!.toLowerCase());
  if (input.category)
    list = list.filter((p) => p.category.toLowerCase().includes(input.category!.toLowerCase()));
  if (input.maxPrice)
    list = list.filter((p) => p.priceFrom !== null && p.priceFrom <= input.maxPrice!);
  if (input.minBattery)
    list = list.filter((p) => (p.batteryMah ?? 0) >= (input.minBattery as number));

  if (t.length) {
    list = list
      .map((p) => ({
        p,
        s: score([p.brand, p.model, p.category, p.description, p.coils ?? ""], t),
      }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.p);
  } else {
    list = [...list].sort((a, b) => (a.priceFrom ?? Infinity) - (b.priceFrom ?? Infinity));
  }

  return list.slice(0, input.limit ?? 6);
}

export async function getProduct(identifier: string) {
  const all = await loadProducts();
  const key = identifier.toLowerCase().trim();
  const bySlug = all.find((p) => p.slug.toLowerCase() === key);
  if (bySlug) return bySlug;
  const byName = all.find((p) => `${p.brand} ${p.model}`.toLowerCase() === key);
  if (byName) return byName;
  const fuzzy = await searchProducts({ query: identifier, limit: 1 });
  return fuzzy[0] ?? null;
}

export async function compareProducts(identifiers: string[]) {
  const found = await Promise.all(identifiers.map((i) => getProduct(i)));
  return found.filter((p): p is CatalogProduct => p !== null);
}

export async function searchArticles(query: string, limit = 4) {
  const all = await loadArticles();
  const t = terms(query);
  if (!t.length) return all.slice(0, limit);
  return all
    .map((a) => ({ a, s: score([a.title, a.excerpt, a.category, ...a.tags], t) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.a);
}

export async function catalogStats() {
  const [products, articles] = await Promise.all([loadProducts(), loadArticles()]);
  const brands = new Set(products.map((p) => p.brand));
  return {
    connected: catalogConfigured(),
    products: products.length,
    brands: brands.size,
    articles: articles.length,
  };
}
