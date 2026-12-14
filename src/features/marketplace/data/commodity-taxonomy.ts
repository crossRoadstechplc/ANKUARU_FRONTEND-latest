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
import { currentLanguage, translate } from "@/shared/i18n/translate";
import type { MessageKey } from "@/shared/i18n/use-language";

/** I Want To — Buy / ገዢ · Sell / ሽያጭ */
export const POST_INTENTS: {
  id: PostIntent;
  name: string;
  nameAm: string;
  key: MessageKey;
}[] = [
  { id: "buy", key: "intent.buy", name: "Buy", nameAm: "ገዢ" },
  { id: "sell", key: "intent.sell", name: "Sell", nameAm: "ሽያጭ" },
];

/** Category / የምርት ምድቦች — exact bilingual labels */
export const CATEGORIES: CategoryDef[] = [
  { id: "coffee", key: "cat.coffee", name: "Coffee", nameAm: "ቡና" },
  { id: "spices-herbs", key: "cat.spices-herbs", name: "Spice & Herbs", nameAm: "ቅመማ ቅመሞች" },
  { id: "pulses-legumes", key: "cat.pulses-legumes", name: "Pulses & Legumes", nameAm: "ጥራጥሬዎች" },
  { id: "vegetables", key: "cat.vegetables", name: "Vegetables", nameAm: "አትክልቶች" },
  { id: "oil-seeds", key: "cat.oil-seeds", name: "Oil Seeds", nameAm: "የቅባት እህሎች" },
  { id: "fruit-crops", key: "cat.fruit-crops", name: "Fruit Crops", nameAm: "ፍራፍሬዎች" },
  { id: "root-crops", key: "cat.root-crops", name: "Root Crops", nameAm: "የስርስር ሰብሎች" },
  { id: "building-materials", key: "cat.building-materials", name: "Building Materials", nameAm: "የግንባታ እቃዎች" },
  { id: "grains-cereals", key: "cat.grains-cereals", name: "Grains and Cereals", nameAm: "የእህል ሰብሎች" },
];

/** Coffee products — Reject Coffee stays English-only */
export const COFFEE_PRODUCTS: (ProductDef & { id: CoffeeProductId })[] = [
  {
    id: "export-coffee", key: "product.export-coffee",
    categoryId: "coffee",
    name: "Export Coffee",
    nameAm: "ኤክስፖርት ቡና",
  },
  {
    id: "roasted-coffee", key: "product.roasted-coffee",
    categoryId: "coffee",
    name: "Roasted Coffee",
    nameAm: "የተቆላ ቡና",
  },
  {
    id: "reject-coffee", key: "product.reject-coffee",
    categoryId: "coffee",
    name: "Reject Coffee",
  },
];

/** Placeholder products for non-coffee categories (expand later). */
export const GENERIC_PRODUCTS: ProductDef[] = [
  { id: "general", key: "product.general", categoryId: "spices-herbs", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", key: "product.general", categoryId: "pulses-legumes", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", key: "product.general", categoryId: "vegetables", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", key: "product.general", categoryId: "oil-seeds", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", key: "product.general", categoryId: "fruit-crops", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", key: "product.general", categoryId: "root-crops", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", key: "product.general", categoryId: "building-materials", name: "General", nameAm: "አጠቃላይ" },
  { id: "general", key: "product.general", categoryId: "grains-cereals", name: "General", nameAm: "አጠቃላይ" },
];

export const ALL_PRODUCTS: ProductDef[] = [...COFFEE_PRODUCTS, ...GENERIC_PRODUCTS];

export const COFFEE_REGIONS: { id: CoffeeRegion; name: string; key: MessageKey }[] = [
  { id: "yirgacheffe", key: "region.yirgacheffe", name: "Yirgacheffe" },
  { id: "kochere", key: "region.kochere", name: "Kochere" },
  { id: "guji", key: "region.guji", name: "Guji" },
  { id: "limu", key: "region.limu", name: "Limu" },
  { id: "godere", key: "region.godere", name: "Godere" },
  { id: "anderacha", key: "region.anderacha", name: "Anderacha" },
  { id: "bebeka", key: "region.bebeka", name: "Bebeka" },
  { id: "east-wollega", key: "region.east-wollega", name: "East Wollega" },
  { id: "tepi", key: "region.tepi", name: "Tepi" },
  { id: "jimma", key: "region.jimma", name: "Jimma" },
  { id: "bale", key: "region.bale", name: "Bale" },
  { id: "wenago", key: "region.wenago", name: "Wenago" },
  { id: "gelana-abaya", key: "region.gelana-abaya", name: "Gelana Abaya" },
  { id: "sidama", key: "region.sidama", name: "Sidama" },
  { id: "kaffa", key: "region.kaffa", name: "Kaffa" },
  { id: "yeki", key: "region.yeki", name: "Yeki" },
  { id: "bench-maji", key: "region.bench-maji", name: "Bench Maji" },
  { id: "kelem-wollega", key: "region.kelem-wollega", name: "Kelem Wollega" },
  { id: "gimbi", key: "region.gimbi", name: "Gimbi" },
  { id: "lekempti", key: "region.lekempti", name: "Lekempti" },
  { id: "harar", key: "region.harar", name: "Harar" },
  { id: "forest", key: "region.forest", name: "Forest" },
  { id: "illubabor", key: "region.illubabor", name: "Illubabor" },
  { id: "any-region", key: "region.any-region", name: "Any Region" },
];

export const COFFEE_GRADES: CoffeeGrade[] = ["1", "2", "3", "4", "5", "NG", "UG"];

export const COFFEE_PROCESSES: {
  id: CoffeeProcess;
  name: string;
  nameAm: string;
  key: MessageKey;
}[] = [
  { id: "washed", key: "process.washed", name: "Washed", nameAm: "የታጠበ" },
  { id: "unwashed", key: "process.unwashed", name: "Unwashed", nameAm: "ያልታጠበ" },
  { id: "fermented", key: "process.fermented", name: "Fermented", nameAm: "ፈርመንትድ" },
];

export const COFFEE_TRANSACTIONS: {
  id: CoffeeTransaction;
  name: string;
  nameAm: string;
  key: MessageKey;
}[] = [
  { id: "horizontal", key: "transaction.horizontal", name: "Horizontal", nameAm: "ቅብብል" },
  { id: "vertical", key: "transaction.vertical", name: "Vertical", nameAm: "ትስስር" },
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

/** "Coffee / ቡና": English with the Amharic name beside it. */
export function bilingual(name: string, nameAm?: string): string {
  return nameAm ? `${name} / ${nameAm}` : name;
}

/**
 * A taxonomy name in the interface language. English keeps the bilingual
 * "Coffee / ቡና" form; Amharic shows the Amharic name; Afaan Oromoo and Tigrinya show
 * their translation, or the English name for products only the catalog knows.
 */
export function localName(label: { name: string; nameAm?: string | null | undefined; key?: MessageKey | undefined }): string {
  const language = currentLanguage();
  if (language === "en") return bilingual(label.name, label.nameAm ?? undefined);
  if (label.key) return translate(label.key);
  if (language === "am" && label.nameAm) return label.nameAm;
  return label.name;
}

export function displayOrNA(value?: string | null): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : translate("market.na");
}
