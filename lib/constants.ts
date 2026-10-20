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
  { name: "Streaming", color: "#e11d48", icon: "play" },
  { name: "Music", color: "#f59e0b", icon: "music" },
  { name: "Developer Tools", color: "#0ea5e9", icon: "code" },
  { name: "AI & Productivity", color: "#7c6cf6", icon: "sparkles" },
  { name: "Cloud & Hosting", color: "#06b6d4", icon: "cloud" },
  { name: "Domains", color: "#10b981", icon: "globe" },
  { name: "Gaming", color: "#8b5cf6", icon: "gamepad" },
  { name: "Utilities", color: "#64748b", icon: "plug" },
  { name: "Memberships", color: "#ec4899", icon: "id-card" },
  { name: "Finance", color: "#22c55e", icon: "landmark" },
  { name: "Health & Fitness", color: "#f97316", icon: "heart-pulse" },
  { name: "Other", color: "#78716c", icon: "shapes" },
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
  github: "#6e40c9",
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

export function providerColor(name: string | null | undefined): string {
  if (!name) return "#7c6cf6";
  return PROVIDER_COLORS[name.trim().toLowerCase()] ?? "#7c6cf6";
}
