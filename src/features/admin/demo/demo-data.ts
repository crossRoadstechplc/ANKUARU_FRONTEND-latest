/**
 * Demo data for the admin console's frontend-only screens: products and their
 * properties, prices, offers and inquiries, resources, and content and user
 * statistics. Generated from a fixed seed, so every visit starts the same, and
 * replaced by API data when these screens are connected to the backend.
 */
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import type { CategoryId } from "@/features/marketplace/types/commodity";

export type DemoUnit = "MT" | "Quintal" | "kg" | "Bag" | "Piece";
export type DemoCurrency = "ETB" | "USD";

export type DemoProduct = {
  id: string;
  categoryId: CategoryId;
  name: string;
  nameAm: string;
  unit: DemoUnit;
  description: string;
  active: boolean;
  createdAt: string;
};

export type DemoProperty = {
  id: string;
  name: string;
  /** Applies to every product in the category, or to one product. */
  categoryId: CategoryId;
  productId: string | null;
  inputType: "select" | "number" | "text";
  required: boolean;
};

export type DemoPropertyValue = {
  id: string;
  propertyId: string;
  value: string;
  aliases: string[];
};

export type DemoPrice = {
  id: string;
  productId: string;
  /** Price per product unit. */
  price: number;
  currency: DemoCurrency;
  market: string;
  date: string;
};

export type DemoOfferStatus = "Active" | "Pending Review" | "Closed" | "Rejected";

export type DemoOffer = {
  id: string;
  reference: string;
  /** "sell" is an offer, "buy" is an inquiry (a buy request). */
  intent: "sell" | "buy";
  productId: string;
  categoryId: CategoryId;
  quantity: number;
  unit: DemoUnit;
  price: number | null;
  currency: DemoCurrency;
  region: string;
  trader: string;
  status: DemoOfferStatus;
  views: number;
  inquiries: number;
  createdAt: string;
};

export type DemoResource = {
  id: string;
  title: string;
  type: "Guide" | "Report" | "Video" | "Regulation";
  categoryId: CategoryId | "all";
  summary: string;
  body: string;
  link: string;
  status: "Draft" | "Published";
  createdAt: string;
};

export type DemoNewsStat = {
  id: string;
  title: string;
  category: "Market" | "Origins" | "Platform" | "Export" | "Policy";
  publishedAt: string;
  views: number;
  readers: number;
  shares: number;
  avgReadSeconds: number;
  /** Views per day since publication, oldest first. */
  daily: number[];
};

export type DemoSignupWeek = {
  week: string;
  buyers: number;
  sellers: number;
  traders: number;
  kycApproved: number;
};

/** Small, fast, seeded random numbers so the demo is the same on every load. */
function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400_000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

export const REGIONS = [
  "Sidama",
  "Oromia",
  "Amhara",
  "Tigray",
  "Central Ethiopia",
  "South Ethiopia",
  "Benishangul-Gumuz",
  "Gambela",
  "Afar",
  "Somali",
  "Harari",
  "Addis Ababa",
  "Dire Dawa",
];

export const MARKETS = ["ECX Addis Ababa", "Merkato", "Adama", "Hawassa", "Bahir Dar", "Dire Dawa"];

const TRADERS = [
  "Sidama Union",
  "Abebe Kebede Trading",
  "Yirgacheffe Farmers Co-op",
  "Hawassa Agro PLC",
  "Merkato Grain Traders",
  "Humera Sesame Export",
  "Addis Building Supply",
  "Guji Highland Coffee",
  "Ethio Pulses PLC",
  "Rift Valley Fruits",
  "Bale Spice House",
  "Gondar Teff Collectors",
];

type ProductSeed = [id: string, name: string, nameAm: string, unit: DemoUnit, basePriceEtb: number];

const PRODUCT_SEEDS: Record<CategoryId, ProductSeed[]> = {
  coffee: [
    ["export-coffee", "Export Coffee", "ኤክስፖርት ቡና", "Quintal", 52_000],
    ["roasted-coffee", "Roasted Coffee", "የተቆላ ቡና", "kg", 1_150],
    ["reject-coffee", "Reject Coffee", "ሪጀክት ቡና", "Quintal", 21_000],
  ],
  "spices-herbs": [
    ["turmeric", "Turmeric", "እርድ", "Quintal", 9_800],
    ["ginger", "Ginger", "ዝንጅብል", "Quintal", 12_500],
    ["korarima", "Korarima", "ኮረሪማ", "kg", 640],
    ["black-cumin", "Black Cumin", "ጥቁር አዝሙድ", "Quintal", 18_200],
  ],
  "pulses-legumes": [
    ["chickpeas", "Chickpeas", "ሽምብራ", "Quintal", 8_900],
    ["haricot-beans", "Haricot Beans", "ቦሎቄ", "Quintal", 7_400],
    ["lentils", "Lentils", "ምስር", "Quintal", 11_300],
    ["faba-beans", "Faba Beans", "ባቄላ", "Quintal", 7_900],
  ],
  vegetables: [
    ["onion", "Onion", "ሽንኩርት", "Quintal", 4_600],
    ["tomato", "Tomato", "ቲማቲም", "Quintal", 3_900],
    ["green-pepper", "Green Pepper", "ቃሪያ", "Quintal", 5_200],
    ["cabbage", "Cabbage", "ጎመን", "Quintal", 2_100],
  ],
  "oil-seeds": [
    ["white-sesame", "White Sesame (Humera)", "ነጭ ሰሊጥ", "Quintal", 16_800],
    ["niger-seed", "Niger Seed", "ኑግ", "Quintal", 10_400],
    ["soybean", "Soybean", "አኩሪ አተር", "Quintal", 6_800],
    ["linseed", "Linseed", "ተልባ", "Quintal", 9_200],
  ],
  "fruit-crops": [
    ["avocado", "Avocado", "አቮካዶ", "Quintal", 3_400],
    ["mango", "Mango", "ማንጎ", "Quintal", 4_100],
    ["banana", "Banana", "ሙዝ", "Quintal", 2_900],
    ["papaya", "Papaya", "ፓፓያ", "Quintal", 2_600],
  ],
  "root-crops": [
    ["potato", "Potato", "ድንች", "Quintal", 2_700],
    ["sweet-potato", "Sweet Potato", "ስኳር ድንች", "Quintal", 2_200],
    ["taro", "Taro", "ጎደሬ", "Quintal", 2_500],
  ],
  "building-materials": [
    ["cement", "Cement (OPC)", "ሲሚንቶ", "Bag", 1_150],
    ["rebar", "Reinforcement Bar", "ፌሮ ብረት", "Piece", 980],
    ["sand", "Sand", "አሸዋ", "MT", 2_400],
  ],
  "grains-cereals": [
    ["teff", "Teff (Magna)", "ጤፍ", "Quintal", 13_900],
    ["wheat", "Wheat", "ስንዴ", "Quintal", 6_200],
    ["maize", "Maize", "በቆሎ", "Quintal", 4_300],
    ["sorghum", "Sorghum", "ማሽላ", "Quintal", 5_100],
  ],
};

const USD_RATE = 125;

export type DemoData = {
  products: DemoProduct[];
  properties: DemoProperty[];
  propertyValues: DemoPropertyValue[];
  prices: DemoPrice[];
  offers: DemoOffer[];
  resources: DemoResource[];
  newsStats: DemoNewsStat[];
  signups: DemoSignupWeek[];
};

/** The base price of a product, for generating prices and offers. */
export const basePrice = (productId: string) =>
  Object.values(PRODUCT_SEEDS)
    .flat()
    .find(([id]) => id === productId)?.[4] ?? 1_000;

/** Builds the demo data as of `now`. */
export function createDemoData(now = Date.now()): DemoData {
  const rand = random(20261107);
  const pick = <T>(items: readonly T[]) => items[Math.floor(rand() * items.length)]!;
  const between = (min: number, max: number) => min + rand() * (max - min);

  const products: DemoProduct[] = CATEGORIES.flatMap((category) =>
    PRODUCT_SEEDS[category.id].map(([id, name, nameAm, unit]) => ({
      id,
      categoryId: category.id,
      name,
      nameAm,
      unit,
      description: `${name} traded on ANKUARU, quoted per ${unit.toLowerCase()}.`,
      active: true,
      createdAt: isoDay(now - 200 * DAY),
    })),
  );

  const properties: DemoProperty[] = [
    {
      id: "prop-coffee-grade",
      name: "Grade",
      categoryId: "coffee",
      productId: null,
      inputType: "select",
      required: true,
    },
    {
      id: "prop-coffee-process",
      name: "Processing",
      categoryId: "coffee",
      productId: null,
      inputType: "select",
      required: true,
    },
    {
      id: "prop-coffee-region",
      name: "Origin",
      categoryId: "coffee",
      productId: null,
      inputType: "select",
      required: true,
    },
    {
      id: "prop-coffee-moisture",
      name: "Moisture (%)",
      categoryId: "coffee",
      productId: "export-coffee",
      inputType: "number",
      required: false,
    },
    {
      id: "prop-sesame-purity",
      name: "Purity",
      categoryId: "oil-seeds",
      productId: "white-sesame",
      inputType: "select",
      required: true,
    },
    {
      id: "prop-fruit-size",
      name: "Size",
      categoryId: "fruit-crops",
      productId: null,
      inputType: "select",
      required: false,
    },
    {
      id: "prop-grain-variety",
      name: "Variety",
      categoryId: "grains-cereals",
      productId: "teff",
      inputType: "select",
      required: true,
    },
    {
      id: "prop-pulse-quality",
      name: "Quality class",
      categoryId: "pulses-legumes",
      productId: null,
      inputType: "select",
      required: false,
    },
  ];

  const values: [string, string[]][] = [
    ["prop-coffee-grade", ["Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Under Grade"]],
    ["prop-coffee-process", ["Washed", "Natural", "Honey"]],
    ["prop-coffee-region", ["Yirgacheffe", "Sidama", "Guji", "Limu", "Jimma", "Harar", "Kaffa"]],
    ["prop-sesame-purity", ["99/1/1", "98/2/2", "97/3/3"]],
    ["prop-fruit-size", ["Small", "Medium", "Large", "Export size"]],
    ["prop-grain-variety", ["Magna (white)", "Mixed", "Red"]],
    ["prop-pulse-quality", ["Export", "Local premium", "Local standard"]],
  ];
  const propertyValues: DemoPropertyValue[] = values.flatMap(([propertyId, names]) =>
    names.map((value) => ({
      id: `${propertyId}-${value.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      propertyId,
      value,
      aliases: value === "Sidama" ? ["sidamo"] : [],
    })),
  );

  // Weekly market prices over the last 26 weeks, drifting around each base price.
  const prices: DemoPrice[] = [];
  for (const product of products) {
    let level = basePrice(product.id) * between(0.9, 1.0);
    const market = pick(MARKETS);
    for (let week = 25; week >= 0; week -= 1) {
      level *= 1 + between(-0.035, 0.05);
      prices.push({
        id: `price-${product.id}-${week}`,
        productId: product.id,
        price: Math.round(level),
        currency: "ETB",
        market,
        date: isoDay(now - week * 7 * DAY),
      });
    }
  }

  // Offers and inquiries over the last 180 days, busier lately and for coffee.
  const offers: DemoOffer[] = [];
  for (let index = 0; index < 260; index += 1) {
    const product =
      rand() < 0.3 ? pick(products.filter((p) => p.categoryId === "coffee")) : pick(products);
    const ageDays = Math.floor(Math.pow(rand(), 1.6) * 180);
    const intent = rand() < 0.62 ? "sell" : "buy";
    const usd = product.categoryId === "coffee" && rand() < 0.35;
    const etb = basePrice(product.id) * between(0.82, 1.22);
    const status: DemoOfferStatus =
      ageDays > 60
        ? pick(["Closed", "Closed", "Active", "Rejected"] as const)
        : ageDays < 3
          ? pick(["Pending Review", "Active"] as const)
          : pick(["Active", "Active", "Active", "Pending Review", "Closed"] as const);
    offers.push({
      id: `offer-${index + 1}`,
      reference: `ANK-${intent === "sell" ? "OFR" : "INQ"}-${String(1000 + index)}`,
      intent,
      productId: product.id,
      categoryId: product.categoryId,
      quantity: Math.round(between(5, product.unit === "kg" ? 2_000 : 600)),
      unit: product.unit,
      price:
        rand() < 0.12 ? null : usd ? Math.round((etb / USD_RATE) * 100) / 100 : Math.round(etb),
      currency: usd ? "USD" : "ETB",
      region: pick(REGIONS),
      trader: pick(TRADERS),
      status,
      views: Math.round(between(8, 420) * (status === "Active" ? 1.4 : 1)),
      inquiries: Math.round(between(0, 14)),
      createdAt: new Date(now - ageDays * DAY - Math.floor(rand() * DAY)).toISOString(),
    });
  }
  offers.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const resources: DemoResource[] = [
    {
      id: "res-1",
      title: "Coffee grading guide for exporters",
      type: "Guide",
      categoryId: "coffee",
      summary: "How ECX grades are assigned and what buyers expect at each grade.",
      body: "Grades 1 and 2 are specialty export lots…",
      link: "",
      status: "Published",
      createdAt: isoDay(now - 40 * DAY),
    },
    {
      id: "res-2",
      title: "Sesame export quality standards 2026",
      type: "Regulation",
      categoryId: "oil-seeds",
      summary: "Purity and moisture limits for sesame shipped through Djibouti.",
      body: "Exported sesame must meet 99/1/1 purity…",
      link: "",
      status: "Published",
      createdAt: isoDay(now - 22 * DAY),
    },
    {
      id: "res-3",
      title: "Quarterly pulses market report",
      type: "Report",
      categoryId: "pulses-legumes",
      summary: "Chickpea and haricot bean prices and volumes for the last quarter.",
      body: "Haricot bean prices rose 8% over the quarter…",
      link: "",
      status: "Draft",
      createdAt: isoDay(now - 3 * DAY),
    },
  ];

  const newsTitles: [string, DemoNewsStat["category"]][] = [
    ["Coffee export volumes rise for the third month", "Export"],
    ["New sesame harvest arrives in Humera", "Origins"],
    ["ANKUARU adds staff approval for listings", "Platform"],
    ["Teff prices steady ahead of the Meher harvest", "Market"],
    ["Export licence renewals move online", "Policy"],
    ["Avocado buyers look to the Gulf", "Market"],
  ];
  const newsStats: DemoNewsStat[] = newsTitles.map(([title, category], index) => {
    const age = 4 + index * 9;
    const daily = Array.from({ length: Math.min(age, 30) }, (_, day) =>
      Math.round(between(20, 90) * Math.exp(-day / 9) + between(2, 12)),
    );
    const views = daily.reduce((sum, value) => sum + value, 0);
    return {
      id: `news-${index + 1}`,
      title,
      category,
      publishedAt: isoDay(now - age * DAY),
      views,
      readers: Math.round(views * between(0.55, 0.8)),
      shares: Math.round(views * between(0.02, 0.07)),
      avgReadSeconds: Math.round(between(45, 210)),
      daily,
    };
  });

  const signups: DemoSignupWeek[] = Array.from({ length: 26 }, (_, index) => {
    const weeksAgo = 25 - index;
    const growth = 1 + index / 20;
    return {
      week: isoDay(now - weeksAgo * 7 * DAY),
      buyers: Math.round(between(4, 12) * growth),
      sellers: Math.round(between(3, 10) * growth),
      traders: Math.round(between(1, 6) * growth),
      kycApproved: Math.round(between(2, 9) * growth),
    };
  });

  return { products, properties, propertyValues, prices, offers, resources, newsStats, signups };
}
