export const CURRENCIES = [
  "USD", "EUR", "GBP", "PKR", "INR", "AED", "SAR", "CAD", "AUD", "JPY",
  "CNY", "CHF", "SGD", "HKD", "NZD", "SEK", "NOK", "DKK", "PLN", "TRY",
  "ZAR", "BRL", "MXN", "KRW", "IDR", "MYR", "THB", "PHP", "QAR", "KWD",
] as const;

export interface DefaultCategory {
  name: string;
  color: string;
  icon: string;
}

/** Categories created for every new user (also used by the demo seed). */
export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  { name: "Streaming", color: "#c0563f", icon: "play" },
  { name: "Music", color: "#b7791f", icon: "music" },
  { name: "Developer Tools", color: "#5a5f4a", icon: "code" },
  { name: "AI & Productivity", color: "#0c7a43", icon: "sparkles" },
  { name: "Cloud & Hosting", color: "#8a8578", icon: "cloud" },
  { name: "Domains", color: "#2f6e4e", icon: "globe" },
  { name: "Gaming", color: "#a3532f", icon: "gamepad" },
  { name: "Utilities", color: "#77735f", icon: "plug" },
  { name: "Memberships", color: "#96690f", icon: "id-card" },
  { name: "Finance", color: "#3e6b4f", icon: "landmark" },
  { name: "Health & Fitness", color: "#c17a3d", icon: "heart-pulse" },
  { name: "Other", color: "#6e6a5c", icon: "shapes" },
];

export const TIMEZONES = [
  "UTC", "Asia/Karachi", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore",
  "Asia/Tokyo", "Australia/Sydney", "Europe/London", "Europe/Berlin",
  "Europe/Paris", "America/New_York", "America/Chicago", "America/Denver",
  "America/Los_Angeles", "America/Toronto", "America/Sao_Paulo",
] as const;

/** Brand-ish accent per provider for logo chips (text initials + color). */
export const PROVIDER_COLORS: Record<string, string> = {
  netflix: "#e50914",
  spotify: "#1db954",
  github: "#434b54",
  chatgpt: "#10a37f",
  openai: "#10a37f",
  vercel: "#888888",
  youtube: "#ff0000",
  amazon: "#ff9900",
  apple: "#a3a3a3",
  google: "#4285f4",
  microsoft: "#00a4ef",
  notion: "#9b9b9b",
  figma: "#a259ff",
  adobe: "#eb1000",
  dropbox: "#0061ff",
  icloud: "#3693f3",
};

/** Warm editorial palette used for providers without a known brand color. */
const FALLBACK_PALETTE = [
  "#0c7a43",
  "#b7791f",
  "#a3532f",
  "#4c6444",
  "#2f6e4e",
  "#96690f",
  "#5a5f4a",
  "#c17a3d",
];

export function providerColor(name: string | null | undefined): string {
  if (!name) return FALLBACK_PALETTE[0];
  const known = PROVIDER_COLORS[name.trim().toLowerCase()];
  if (known) return known;
  let hash = 0;
  const key = name.trim().toLowerCase();
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return FALLBACK_PALETTE[hash % FALLBACK_PALETTE.length];
}
