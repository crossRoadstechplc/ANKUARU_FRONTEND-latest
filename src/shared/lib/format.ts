export function formatQty(kg: number) {
  if (kg >= 1000) {
    return `${(kg / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })} MT`;
  }
  return `${kg.toLocaleString("en-US")} kg`;
}

export function formatIndicativePrice(usdPerKg: number | null | undefined) {
  if (usdPerKg == null) return "Price on RFQ";
  return `$${usdPerKg.toFixed(2)} / kg`;
}

export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
}
