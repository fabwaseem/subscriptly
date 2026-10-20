/**
 * Client-safe import field definitions, column-mapping helpers, and the
 * pure types shared by the import wizard (browser) and the import/export
 * service (server). This module must never import database code — the
 * wizard bundle depends on it.
 */

export const IMPORT_FIELDS = [
  "name",
  "provider",
  "amount",
  "currency",
  "intervalCount",
  "intervalUnit",
  "billingAnchor",
  "startDate",
  "trialEndsAt",
  "status",
  "category",
  "paymentMethod",
  "tags",
  "notes",
] as const;

export type ImportField = (typeof IMPORT_FIELDS)[number];

export const IMPORT_FIELD_LABELS: Record<ImportField, string> = {
  name: "Name",
  provider: "Provider",
  amount: "Amount",
  currency: "Currency",
  intervalCount: "Interval count",
  intervalUnit: "Interval unit",
  billingAnchor: "Billing / next charge date",
  startDate: "Start date",
  trialEndsAt: "Trial ends",
  status: "Status",
  category: "Category",
  paymentMethod: "Payment method",
  tags: "Tags (; separated)",
  notes: "Notes",
};

/** header (normalized) -> field */
const HEADER_SYNONYMS: Record<string, ImportField> = {
  name: "name",
  subscription: "name",
  subscriptionname: "name",
  service: "name",
  provider: "provider",
  vendor: "provider",
  company: "provider",
  amount: "amount",
  price: "amount",
  cost: "amount",
  charge: "amount",
  currency: "currency",
  intervalcount: "intervalCount",
  every: "intervalCount",
  count: "intervalCount",
  intervalunit: "intervalUnit",
  interval: "intervalUnit",
  unit: "intervalUnit",
  frequency: "intervalUnit",
  billinganchor: "billingAnchor",
  billingdate: "billingAnchor",
  nextbilling: "billingAnchor",
  nextbillingdate: "billingAnchor",
  nextcharge: "billingAnchor",
  renewaldate: "billingAnchor",
  startdate: "startDate",
  started: "startDate",
  start: "startDate",
  trialendsat: "trialEndsAt",
  trialend: "trialEndsAt",
  trialends: "trialEndsAt",
  status: "status",
  state: "status",
  category: "category",
  categoryname: "category",
  paymentmethod: "paymentMethod",
  payment: "paymentMethod",
  paymentmethodname: "paymentMethod",
  card: "paymentMethod",
  tags: "tags",
  tag: "tags",
  notes: "notes",
  note: "notes",
  description: "notes",
};

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Sensible auto-guesses for a column mapping: CSV header -> import field.
 * Unknown headers (including any `userId` column) map to null and are ignored.
 */
export function autoGuessMapping(
  headers: string[],
): Record<string, ImportField | null> {
  const mapping: Record<string, ImportField | null> = {};
  const used = new Set<ImportField>();
  for (const header of headers) {
    const guess = HEADER_SYNONYMS[normalizeHeader(header)] ?? null;
    if (guess && !used.has(guess)) {
      mapping[header] = guess;
      used.add(guess);
    } else {
      mapping[header] = null;
    }
  }
  return mapping;
}

export const VALID_INTERVAL_UNITS = ["WEEK", "MONTH", "QUARTER", "YEAR"] as const;
export const VALID_STATUSES = ["ACTIVE", "TRIAL", "PAUSED", "CANCELLED", "EXPIRED"] as const;

export interface ExistingSubscriptionRef {
  name: string;
  amountMinor: number;
  currency: string;
}

export interface ValidatedSubscriptionData {
  name: string;
  provider: string | null;
  amount: string;
  amountMinor: number;
  currency: string;
  intervalCount: number;
  intervalUnit: (typeof VALID_INTERVAL_UNITS)[number];
  billingAnchor: string;
  startDate: string | null;
  trialEndsAt: string | null;
  status: (typeof VALID_STATUSES)[number];
  categoryName: string | null;
  paymentMethodName: string | null;
  tags: string[];
  notes: string | null;
}

export interface RowValidation {
  /** 1-based data-row number (first data row = 1) for display. */
  rowNumber: number;
  raw: Record<string, string>;
  data: ValidatedSubscriptionData | null;
  errors: string[];
  isDuplicate: boolean;
}

export interface CsvPreview {
  headers: string[];
  totalRows: number;
  validations: RowValidation[];
  validCount: number;
  duplicateCount: number;
  errorCount: number;
}
