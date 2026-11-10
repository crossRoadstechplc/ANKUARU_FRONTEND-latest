export type CoffeeOrigin = "Yirgacheffe" | "Sidama" | "Guji" | "Jimma" | "Harrar";

export type ProcessingMethod = "Washed" | "Natural" | "Honey" | "Anaerobic";

export type SortOption = "featured" | "price-asc" | "price-desc" | "quantity";

export type RfqStatus = "Open" | "Closing Soon" | "Closed";

export type VerificationStatus = "Verified" | "Pending" | "Unverified";

export interface CoffeeLot {
  id: string;
  name: string;
  origin: CoffeeOrigin;
  grade: string;
  processingMethod: ProcessingMethod;
  availableQuantityKg: number;
  supplierId: string;
  indicativePriceUsdPerKg?: number | null;
  imageUrl: string;
  altitudeMasl?: number;
  harvestYear?: number;
  cuppingNotes?: string;
  featured?: boolean;
  demoLabel?: string;
}

export interface OriginInfo {
  id: CoffeeOrigin;
  name: CoffeeOrigin;
  region: string;
  description: string;
  imageUrl: string;
}

export interface Supplier {
  id: string;
  name: string;
  location: string;
  specialization: string;
  availableLots: number;
  verificationStatus: VerificationStatus;
  profilePreview: string;
  founded?: string;
}

export interface RfqOpportunity {
  id: string;
  reference: string;
  coffeeType: string;
  grade: string;
  quantityKg: number;
  deliveryLocation: string;
  quotationDeadline: string;
  status: RfqStatus;
  notes: string;
}

export interface MarketplaceFilters {
  search: string;
  origin: CoffeeOrigin | "All";
  processingMethod: ProcessingMethod | "All";
  grade: string;
  sort: SortOption;
}
