export type CurrencyCode =
  | "NGN"
  | "USD"
  | "GBP"
  | "EUR"
  | "GHS"
  | "KES"
  | "ZAR"
  | "CAD";

export interface CurrencyConfig {
  code: CurrencyCode;
  locale: string;
  label: string;
  rateFromNGN: number;
  samplePickup: string;
  sampleDropoff: string;
  supportPhone: string;
  cityLabel: string;
}

export const SUPPORTED_CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  NGN: {
    code: "NGN",
    locale: "en-NG",
    label: "NGN (₦)",
    rateFromNGN: 1,
    samplePickup: "Lekki Phase 1",
    sampleDropoff: "Ajah",
    supportPhone: "+234 800 CODA EXP",
    cityLabel: "Lagos",
  },
  USD: {
    code: "USD",
    locale: "en-US",
    label: "USD ($)",
    rateFromNGN: 1 / 1550,
    samplePickup: "Downtown",
    sampleDropoff: "Midtown Hub",
    supportPhone: "+1 (800) 555-0199",
    cityLabel: "your city",
  },
  GBP: {
    code: "GBP",
    locale: "en-GB",
    label: "GBP (£)",
    rateFromNGN: 1 / 1980,
    samplePickup: "Canary Wharf",
    sampleDropoff: "Shoreditch",
    supportPhone: "+44 20 7946 0921",
    cityLabel: "London",
  },
  EUR: {
    code: "EUR",
    locale: "de-DE",
    label: "EUR (€)",
    rateFromNGN: 1 / 1680,
    samplePickup: "Central District",
    sampleDropoff: "Tech Park",
    supportPhone: "+49 30 901820",
    cityLabel: "your city",
  },
  GHS: {
    code: "GHS",
    locale: "en-GH",
    label: "GHS (₵)",
    rateFromNGN: 1 / 100,
    samplePickup: "Osu Oxford St",
    sampleDropoff: "East Legon",
    supportPhone: "+233 30 274 0190",
    cityLabel: "Accra",
  },
  KES: {
    code: "KES",
    locale: "en-KE",
    label: "KES (KSh)",
    rateFromNGN: 1 / 12,
    samplePickup: "Westlands",
    sampleDropoff: "Kilimani",
    supportPhone: "+254 20 765 0910",
    cityLabel: "Nairobi",
  },
  ZAR: {
    code: "ZAR",
    locale: "en-ZA",
    label: "ZAR (R)",
    rateFromNGN: 1 / 85,
    samplePickup: "Sandton Central",
    sampleDropoff: "Rosebank",
    supportPhone: "+27 10 500 1920",
    cityLabel: "Johannesburg",
  },
  CAD: {
    code: "CAD",
    locale: "en-CA",
    label: "CAD ($)",
    rateFromNGN: 1 / 1120,
    samplePickup: "King West",
    sampleDropoff: "North York",
    supportPhone: "+1 (416) 555-0148",
    cityLabel: "Toronto",
  },
};

export function detectInitialCurrency(): CurrencyCode {
  if (typeof window === "undefined") return "NGN";
  const saved = window.localStorage.getItem("coda_currency") as CurrencyCode | null;
  if (saved && saved in SUPPORTED_CURRENCIES) return saved;

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const lang = (navigator.language || "").toUpperCase();

  if (tz.includes("Lagos") || lang.includes("-NG")) return "NGN";
  if (tz.includes("Accra") || lang.includes("-GH")) return "GHS";
  if (tz.includes("Nairobi") || lang.includes("-KE")) return "KES";
  if (tz.includes("Johannesburg") || lang.includes("-ZA")) return "ZAR";
  if (tz.includes("London") || lang.includes("-GB")) return "GBP";
  if (tz.includes("Toronto") || tz.includes("Vancouver") || lang.includes("-CA")) return "CAD";
  if (tz.startsWith("Europe/")) return "EUR";
  if (tz.startsWith("America/")) return "USD";

  return "NGN";
}

export function formatMoneyFromNGN(
  amountInNGN: number,
  currency: CurrencyCode
): string {
  const cfg = SUPPORTED_CURRENCIES[currency] || SUPPORTED_CURRENCIES.NGN;
  const converted = amountInNGN * cfg.rateFromNGN;
  const isWhole = currency === "NGN" || currency === "KES";

  return new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency: cfg.code,
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  }).format(isWhole ? Math.round(converted / 50) * 50 : converted);
}
