import type {
  CategoryDef,
  CategoryId,
  CoffeeGrade,
  CoffeeProcess,
  CoffeeProductId,
  CoffeeRegion,
  CoffeeTransaction,
  PostIntent,
  ProductDef,
} from "@/features/marketplace/types/commodity";

/** I Want To — Buy / ገዢ · Sell / ሽያጭ */
export const POST_INTENTS: {
  id: PostIntent;
  name: string;
  nameAm: string;
}[] = [
  { id: "buy", name: "Buy", nameAm: "ገዢ" },
  { id: "sell", name: "Sell", nameAm: "ሽያጭ" },
];

/** Category / የምርት ምድቦች — exact bilingual labels */
export const CATEGORIES: CategoryDef[] = [
  { id: "coffee", name: "Coffee", nameAm: "ቡና" },
  { id: "spices-herbs", name: "Spice & Herbs", nameAm: "ቅመማ ቅመሞች" },
  { id: "pulses-legumes", name: "Pulses & Legumes", nameAm: "ጥራጥሬዎች" },
  { id: "vegetables", name: "Vegetables", nameAm: "አትክልቶች" },
  { id: "oil-seeds", name: "Oil Seeds", nameAm: "የቅባት እህሎች" },
  { id: "fruit-crops", name: "Fruit Crops", nameAm: "ፍራፍሬዎች" },
  { id: "root-crops", name: "Root Crops", nameAm: "የስርስር ሰብሎች" },
  { id: "building-materials", name: "Building Materials", nameAm: "የግንባታ እቃዎች" },
  { id: "grains-cereals", name: "Grains and Cereals", nameAm: "የእህል ሰብሎች" },
];

/** Coffee products — Reject Coffee stays English-only */
export const COFFEE_PRODUCTS: (ProductDef & { id: CoffeeProductId })[] = [
  {
    id: "export-coffee",
    categoryId: "coffee",
    name: "Export Coffee",
    nameAm: "ኤክስፖርት ቡና",
  },
  {
    id: "roasted-coffee",
    categoryId: "coffee",
    name: "Roasted Coffee",
    nameAm: "የተቆላ ቡና",
  },
  {
    id: "reject-coffee",
    categoryId: "coffee",
    name: "Reject Coffee",
  },
];

/** Placeholder products for non-coffee categories (expand later). */
export const GENERIC_PRODUCTS: ProductDef[] = [
  { id: "general", categoryId: "spices-herbs", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", categoryId: "pulses-legumes", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", categoryId: "vegetables", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", categoryId: "oil-seeds", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", categoryId: "fruit-crops", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", categoryId: "root-crops", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", categoryId: "building-materials", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", categoryId: "grains-cereals", name: "General", nameAm: "አጠቃላይ" },
];

export const ALL_PRODUCTS: ProductDef[] = [...COFFEE_PRODUCTS, ...GENERIC_PRODUCTS];

export const COFFEE_REGIONS: { id: CoffeeRegion; name: string }[] = [
  { id: "yirgacheffe", name: "Yirgacheffe" },
  { id: "kochere", name: "Kochere" },
  { id: "guji", name: "Guji" },
  { id: "limu", name: "Limu" },
  { id: "godere", name: "Godere" },
  { id: "anderacha", name: "Anderacha" },
  { id: "bebeka", name: "Bebeka" },
  { id: "east-wollega", name: "East Wollega" },
  { id: "tepi", name: "Tepi" },
  { id: "jimma", name: "Jimma" },
  { id: "bale", name: "Bale" },
  { id: "wenago", name: "Wenago" },
  { id: "gelana-abaya", name: "Gelana Abaya" },
  { id: "sidama", name: "Sidama" },
  { id: "kaffa", name: "Kaffa" },
  { id: "yeki", name: "Yeki" },
  { id: "bench-maji", name: "Bench Maji" },
  { id: "kelem-wollega", name: "Kelem Wollega" },
  { id: "gimbi", name: "Gimbi" },
  { id: "lekempti", name: "Lekempti" },
  { id: "harar", name: "Harar" },
  { id: "forest", name: "Forest" },
  { id: "illubabor", name: "Illubabor" },
  { id: "any-region", name: "Any Region" },
];

export const COFFEE_GRADES: CoffeeGrade[] = ["1", "2", "3", "4", "5", "NG", "UG"];

export const COFFEE_PROCESSES: {
  id: CoffeeProcess;
  name: string;
  nameAm: string;
}[] = [
  { id: "washed", name: "Washed", nameAm: "የታጠበ" },
  { id: "unwashed", name: "Unwashed", nameAm: "ያልታጠበ" },
  { id: "fermented", name: "Fermented", nameAm: "ፈርመንትድ" },
];

export const COFFEE_TRANSACTIONS: {
  id: CoffeeTransaction;
  name: string;
  nameAm: string;
}[] = [
  { id: "horizontal", name: "Horizontal", nameAm: "ቅብብል" },
  { id: "vertical", name: "Vertical", nameAm: "ትስስር" },
];

export function getCategory(id: CategoryId): CategoryDef | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function getProductsForCategory(categoryId: CategoryId): ProductDef[] {
  return ALL_PRODUCTS.filter((p) => p.categoryId === categoryId);
}

export function getProduct(categoryId: CategoryId, productId: string): ProductDef | undefined {
  return ALL_PRODUCTS.find((p) => p.categoryId === categoryId && p.id === productId);
}

export function bilingual(name: string, nameAm?: string): string {
  return nameAm ? `${name} / ${nameAm}` : name;
}

export function displayOrNA(value?: string | null): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : "N/A";
}
