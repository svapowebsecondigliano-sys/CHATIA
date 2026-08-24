import { createClient, type Client } from "@libsql/client";

/**
 * Accesso SOLA LETTURA al DB Turso di ComparaSvapo (prodotti + articoli).
 * Nessuna scrittura passa da qui: ogni funzione esegue solo SELECT.
 * Se le credenziali non sono configurate, il layer catalog usa i dati demo
 * (src/api/catalog/demo.ts) mantenendo identica la forma dei risultati.
 */

let client: Client | null = null;

export function catalogConfigured() {
  return Boolean(process.env.CATALOG_DATABASE_URL);
}

function getClient() {
  if (!catalogConfigured()) return null;
  if (!client) {
    client = createClient({
      url: process.env.CATALOG_DATABASE_URL!,
      authToken: process.env.CATALOG_DATABASE_AUTH_TOKEN,
    });
  }
  return client;
}

const FORBIDDEN = /\b(insert|update|delete|drop|alter|create|replace|attach|pragma)\b/i;

/** Esegue una SELECT sul DB remoto; blocca qualsiasi statement non di lettura. */
export async function readQuery<T = Record<string, unknown>>(
  sql: string,
  args: Record<string, unknown> = {},
): Promise<T[]> {
  const c = getClient();
  if (!c) return [];
  if (FORBIDDEN.test(sql)) throw new Error("Catalog is read-only");
  const res = await c.execute({ sql, args: args as never });
  return res.rows as unknown as T[];
}

/** Cache in memoria con TTL — il catalogo remoto cambia raramente. */
const cache = new Map<string, { at: number; value: unknown }>();

export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await load();
  cache.set(key, { at: Date.now(), value });
  return value;
}

export function clearCatalogCache() {
  cache.clear();
}

/** Prende il primo valore presente tra più possibili nomi di colonna. */
export function pick<T = unknown>(row: Record<string, unknown>, ...keys: string[]): T | undefined {
  for (const k of keys) {
    const v = row[k];
    if (v !== undefined && v !== null && v !== "") return v as T;
  }
  return undefined;
}

/**
 * I prezzi nel DB di ComparaSvapo sono offuscati (encodePrice + salt).
 * Se il valore è già un numero plausibile lo usiamo; altrimenti proviamo
 * la deobfuscazione col salt in env e, in mancanza, segnaliamo il prezzo
 * come non disponibile invece di mostrare un numero sbagliato.
 */
export function decodePrice(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = typeof raw === "number" ? raw : Number(String(raw).replace(",", "."));
  if (Number.isFinite(n) && n > 0.5 && n < 2000) return Math.round(n * 100) / 100;

  const salt = process.env.CATALOG_PRICE_SALT;
  if (salt && Number.isFinite(n)) {
    const offset = Number(salt);
    if (Number.isFinite(offset)) {
      const decoded = (n - offset) / 100;
      if (decoded > 0.5 && decoded < 2000) return Math.round(decoded * 100) / 100;
    }
  }
  return null;
}
