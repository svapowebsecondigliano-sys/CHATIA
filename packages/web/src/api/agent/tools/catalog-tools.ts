import { tool } from "ai";
import z from "zod";
import { compareProducts, getProduct, searchArticles, searchProducts } from "../../catalog";
import { logToolEvent } from "../log";

export const searchProductsTool = tool({
  description:
    "Cerca dispositivi (pod, pod mod, box mod, kit) nel catalogo ComparaSvapo. Usalo ogni volta che l'utente chiede consigli d'acquisto, prezzi, o device con certe caratteristiche. Restituisce specifiche e prezzi per store.",
  inputSchema: z.object({
    query: z.string().describe("Testo libero: marca, modello, o esigenza (es. 'pod compatta MTL')"),
    brand: z.string().optional().describe("Filtro marca esatta, es. Vaporesso"),
    category: z.string().optional().describe("Filtro categoria, es. 'pod mod', 'box mod'"),
    maxPrice: z.number().optional().describe("Prezzo massimo in euro"),
    minBattery: z.number().optional().describe("Batteria minima in mAh"),
    limit: z.number().min(1).max(8).optional(),
  }),
  async execute(input) {
    const started = Date.now();
    const products = await searchProducts(input);
    await logToolEvent("searchProducts", input.query, products.length, Date.now() - started);
    return {
      count: products.length,
      products: products.map((p) => ({
        slug: p.slug,
        brand: p.brand,
        model: p.model,
        category: p.category,
        priceFrom: p.priceFrom,
        batteryMah: p.batteryMah,
        power: p.powerMax ? `${p.powerMin ?? 5}-${p.powerMax}W` : null,
        tankMl: p.tankMl,
        coils: p.coils,
        display: p.display,
        adjustableAirflow: p.adjustableAirflow,
        stores: p.prices.map((s) => ({ store: s.store, price: s.price, partner: s.partner })),
        url: `https://www.comparasvapo.it/prodotto/${p.slug}`,
      })),
    };
  },
});

export const getProductTool = tool({
  description:
    "Scheda completa di un singolo dispositivo (specifiche, pro, contro, prezzi per store). Usalo quando l'utente nomina un device specifico.",
  inputSchema: z.object({
    identifier: z.string().describe("Slug o 'Marca Modello', es. 'vaporesso-xros-4-mini'"),
  }),
  async execute({ identifier }) {
    const started = Date.now();
    const product = await getProduct(identifier);
    await logToolEvent("getProduct", identifier, product ? 1 : 0, Date.now() - started);
    if (!product) return { found: false as const, identifier };
    return {
      found: true as const,
      product: { ...product, url: `https://www.comparasvapo.it/prodotto/${product.slug}` },
    };
  },
});

export const compareProductsTool = tool({
  description:
    "Confronta da 2 a 4 dispositivi affiancati su specifiche e prezzi. Usalo quando l'utente chiede 'meglio X o Y' o un confronto.",
  inputSchema: z.object({
    identifiers: z.array(z.string()).min(2).max(4).describe("Slug o 'Marca Modello' dei device"),
  }),
  async execute({ identifiers }) {
    const started = Date.now();
    const products = await compareProducts(identifiers);
    await logToolEvent(
      "compareProducts",
      identifiers.join(" vs "),
      products.length,
      Date.now() - started,
    );
    return {
      count: products.length,
      products: products.map((p) => ({
        slug: p.slug,
        brand: p.brand,
        model: p.model,
        category: p.category,
        priceFrom: p.priceFrom,
        batteryMah: p.batteryMah,
        power: p.powerMax ? `${p.powerMin ?? 5}-${p.powerMax}W` : null,
        tankMl: p.tankMl,
        coils: p.coils,
        display: p.display,
        adjustableAirflow: p.adjustableAirflow,
        chargingType: p.chargingType,
        pros: p.pros,
        cons: p.cons,
        bestPrice: p.prices.find((s) => s.price !== null) ?? null,
        url: `https://www.comparasvapo.it/prodotto/${p.slug}`,
      })),
    };
  },
});

export const searchArticlesTool = tool({
  description:
    "Cerca articoli, guide, recensioni, confronti e classifiche del blog ComparaSvapo. Usalo per approfondimenti da linkare all'utente.",
  inputSchema: z.object({
    query: z.string().describe("Argomento da cercare, es. 'cambiare resistenza'"),
    limit: z.number().min(1).max(6).optional(),
  }),
  async execute({ query, limit }) {
    const started = Date.now();
    const articles = await searchArticles(query, limit ?? 4);
    await logToolEvent("searchArticles", query, articles.length, Date.now() - started);
    return { count: articles.length, articles };
  },
});
