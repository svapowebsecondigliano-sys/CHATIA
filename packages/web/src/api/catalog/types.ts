export interface CatalogPrice {
  store: string;
  /** null = prezzo non pubblico (es. SvapoWeb su WhatsApp) o non decodificabile */
  price: number | null;
  url: string;
  partner: boolean;
}

export interface CatalogProduct {
  id: number;
  slug: string;
  brand: string;
  model: string;
  category: string;
  description: string;
  imageUrl: string | null;
  priceFrom: number | null;
  batteryMah: number | null;
  powerMin: number | null;
  powerMax: number | null;
  tankMl: number | null;
  coils: string | null;
  display: boolean;
  adjustableAirflow: boolean;
  chargingType: string | null;
  pros: string[];
  cons: string[];
  prices: CatalogPrice[];
}

export interface CatalogArticle {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  publishedAt: string | null;
  url: string;
}
