/**
 * Import / export service.
 *
 * Exports: CSV (subscriptions) and JSON (full backup).
 * Imports: a 3-step CSV flow (text -> column mapping -> validated preview ->
 * confirm) and a JSON restore. Every write is scoped to the session user —
 * the userId always comes from the caller (derived from `requireUser()` in
 * the server action), never from the uploaded payload. Any `userId` present
 * in a CSV row or backup file is ignored.
 *
 * Pure helpers (`autoGuessMapping`, `mapCsvRows`, `validateImportRows`,
 * `buildSubscriptionsCsvRows`, …) live at module top level so they can be
 * unit-tested without a database. DB helpers dynamically import prisma so
 * importing this module never requires DATABASE_URL.
 */
import { z } from "zod";
import { parseCsv, parseCsvWithHeaders, stringifyCsv } from "../csv";
import { minorToDecimalString, parseMoneyToMinor } from "../money";

// ---------------------------------------------------------------------------
// Shared types & field definitions
// ---------------------------------------------------------------------------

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

/**
 * Apply a column mapping to raw CSV rows. Only whitelisted import fields are
 * produced — a `userId` column or field can never flow through this function.
 */
export function mapCsvRows(
  headers: string[],
  rawRows: string[][],
  mapping: Record<string, ImportField | null | string>,
): Record<string, string>[] {
  return rawRows.map((cells) => {
    const out: Record<string, string> = {};
    headers.forEach((header, idx) => {
      const field = mapping[header];
      if (field && (IMPORT_FIELDS as readonly string[]).includes(field)) {
        out[field] = (cells[idx] ?? "").trim();
      }
    });
    return out;
  });
}

// ---------------------------------------------------------------------------
// Row validation (pure)
// ---------------------------------------------------------------------------

const VALID_INTERVAL_UNITS = ["WEEK", "MONTH", "QUARTER", "YEAR"] as const;
const VALID_STATUSES = ["ACTIVE", "TRIAL", "PAUSED", "CANCELLED", "EXPIRED"] as const;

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

function isValidDateString(value: string): boolean {
  if (!value) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}

function toIsoDate(value: string): string {
  return new Date(value).toISOString().slice(0, 10);
}

function duplicateKey(name: string, amountMinor: number, currency: string): string {
  return `${name.trim().toLowerCase()}|${amountMinor}|${currency.toUpperCase()}`;
}

/**
 * Strip anything that is not a whitelisted import field from a raw mapped
 * row. This is the isolation guard: even if a caller passes a row object
 * that contains `userId` (or any other extra key), it is dropped here.
 */
export function sanitizeMappedRow(
  raw: Record<string, unknown>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const field of IMPORT_FIELDS) {
    const value = raw[field];
    if (typeof value === "string") out[field] = value;
    else if (typeof value === "number") out[field] = String(value);
  }
  return out;
}

/**
 * Validate mapped rows against `subscriptionInput` semantics (name required,
 * money parsed via `parseMoneyToMinor`, dates parseable, enums checked).
 * Duplicates are detected by name + amount + currency against existing subs.
 */
export function validateImportRows(
  mappedRows: Record<string, unknown>[],
  existing: ExistingSubscriptionRef[],
): RowValidation[] {
  const existingKeys = new Set(
    existing.map((s) => duplicateKey(s.name, s.amountMinor, s.currency)),
  );
  const seenInFile = new Set<string>();

  return mappedRows.map((rawInput, idx) => {
    const raw = sanitizeMappedRow(rawInput);
    const errors: string[] = [];

    const name = (raw.name ?? "").trim();
    if (!name) errors.push("Missing name");
    else if (name.length > 120) errors.push("Name is too long (max 120)");

    const currencyRaw = (raw.currency ?? "USD").trim().toUpperCase();
    const currency = currencyRaw || "USD";
    if (!/^[A-Z]{3}$/.test(currency)) errors.push(`Invalid currency "${raw.currency ?? ""}"`);

    const amountRaw = (raw.amount ?? "").trim();
    let amountMinor: number | null = null;
    if (!amountRaw) {
      errors.push("Missing amount");
    } else {
      amountMinor = parseMoneyToMinor(amountRaw, currency);
      if (amountMinor === null) errors.push(`Invalid amount "${amountRaw}"`);
      else if (amountMinor < 0) errors.push("Amount must not be negative");
    }

    let intervalCount = 1;
    const intervalCountRaw = (raw.intervalCount ?? "").trim();
    if (intervalCountRaw) {
      const parsed = Number(intervalCountRaw);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 365) {
        errors.push(`Invalid interval count "${intervalCountRaw}"`);
      } else intervalCount = parsed;
    }

    let intervalUnit: (typeof VALID_INTERVAL_UNITS)[number] = "MONTH";
    const intervalUnitRaw = (raw.intervalUnit ?? "").trim().toUpperCase();
    if (intervalUnitRaw) {
      const normalized =
        intervalUnitRaw === "MONTHLY"
          ? "MONTH"
          : intervalUnitRaw === "YEARLY" || intervalUnitRaw === "ANNUAL"
            ? "YEAR"
            : intervalUnitRaw === "WEEKLY"
              ? "WEEK"
              : intervalUnitRaw === "QUARTERLY"
                ? "QUARTER"
                : intervalUnitRaw;
      if ((VALID_INTERVAL_UNITS as readonly string[]).includes(normalized)) {
        intervalUnit = normalized as typeof intervalUnit;
      } else {
        errors.push(`Invalid interval unit "${raw.intervalUnit}"`);
      }
    }

    const billingAnchorRaw = (raw.billingAnchor ?? "").trim();
    let billingAnchor = "";
    if (!billingAnchorRaw) {
      errors.push("Missing billing date");
    } else if (!isValidDateString(billingAnchorRaw)) {
      errors.push(`Invalid billing date "${billingAnchorRaw}"`);
    } else {
      billingAnchor = toIsoDate(billingAnchorRaw);
    }

    const startDateRaw = (raw.startDate ?? "").trim();
    let startDate: string | null = null;
    if (startDateRaw) {
      if (!isValidDateString(startDateRaw)) errors.push(`Invalid start date "${startDateRaw}"`);
      else startDate = toIsoDate(startDateRaw);
    }

    const trialRaw = (raw.trialEndsAt ?? "").trim();
    let trialEndsAt: string | null = null;
    if (trialRaw) {
      if (!isValidDateString(trialRaw)) errors.push(`Invalid trial end date "${trialRaw}"`);
      else trialEndsAt = toIsoDate(trialRaw);
    }

    let status: (typeof VALID_STATUSES)[number] = "ACTIVE";
    const statusRaw = (raw.status ?? "").trim().toUpperCase();
    if (statusRaw) {
      if ((VALID_STATUSES as readonly string[]).includes(statusRaw)) {
        status = statusRaw as typeof status;
      } else {
        errors.push(`Invalid status "${raw.status}"`);
      }
    }

    const tags = (raw.tags ?? "")
      .split(";")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12);

    const isDuplicate =
      amountMinor !== null &&
      name.length > 0 &&
      (existingKeys.has(duplicateKey(name, amountMinor, currency)) ||
        seenInFile.has(duplicateKey(name, amountMinor, currency)));
    if (amountMinor !== null && name) {
      seenInFile.add(duplicateKey(name, amountMinor, currency));
    }

    const data: ValidatedSubscriptionData | null =
      errors.length === 0 && amountMinor !== null
        ? {
            name,
            provider: (raw.provider ?? "").trim() || null,
            amount: amountRaw,
            amountMinor,
            currency,
            intervalCount,
            intervalUnit,
            billingAnchor,
            startDate,
            trialEndsAt,
            status,
            categoryName: (raw.category ?? "").trim() || null,
            paymentMethodName: (raw.paymentMethod ?? "").trim() || null,
            tags,
            notes: (raw.notes ?? "").trim() || null,
          }
        : null;

    return { rowNumber: idx + 1, raw, data, errors, isDuplicate };
  });
}

// ---------------------------------------------------------------------------
// CSV export (pure row builder + DB wrapper)
// ---------------------------------------------------------------------------

export const CSV_EXPORT_HEADERS = [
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

export interface ExportSubscriptionLike {
  name: string;
  provider: string | null;
  amountMinor: number;
  currency: string;
  intervalCount: number;
  intervalUnit: string;
  billingAnchor: Date;
  startDate: Date;
  trialEndsAt: Date | null;
  status: string;
  category?: { name: string } | null;
  paymentMethod?: { name: string } | null;
  tags: string[];
  notes: string | null;
}

function dateCell(d: Date | null | undefined): string {
  return d ? d.toISOString().slice(0, 10) : "";
}

export function buildSubscriptionsCsv(subs: ExportSubscriptionLike[]): string {
  const rows: string[][] = [[...CSV_EXPORT_HEADERS]];
  for (const sub of subs) {
    rows.push([
      sub.name,
      sub.provider ?? "",
      minorToDecimalString(sub.amountMinor, sub.currency),
      sub.currency,
      String(sub.intervalCount),
      sub.intervalUnit,
      dateCell(sub.billingAnchor),
      dateCell(sub.startDate),
      dateCell(sub.trialEndsAt),
      sub.status,
      sub.category?.name ?? "",
      sub.paymentMethod?.name ?? "",
      sub.tags.join("; "),
      sub.notes ?? "",
    ]);
  }
  return stringifyCsv(rows);
}

// ---------------------------------------------------------------------------
// DB helpers
// ---------------------------------------------------------------------------

async function getDb() {
  const { prisma } = await import("@/lib/db");
  return prisma;
}

export async function exportSubscriptionsCsv(userId: string): Promise<string> {
  const prisma = await getDb();
  const subs = await prisma.subscription.findMany({
    where: { userId },
    include: { category: true, paymentMethod: true },
    orderBy: { name: "asc" },
  });
  return buildSubscriptionsCsv(subs);
}

export interface JsonBackup {
  exportedAt: string;
  subscriptions: unknown[];
  categories: unknown[];
  paymentMethods: unknown[];
  charges: unknown[];
  priceHistory: unknown[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

export async function buildJsonBackup(userId: string): Promise<JsonBackup> {
  const prisma = await getDb();
  const [subscriptions, categories, paymentMethods, charges, priceHistory] =
    await Promise.all([
      prisma.subscription.findMany({
        where: { userId },
        include: { category: { select: { name: true } }, paymentMethod: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
      }),
      prisma.category.findMany({ where: { userId }, orderBy: { name: "asc" } }),
      prisma.paymentMethod.findMany({ where: { userId }, orderBy: { name: "asc" } }),
      prisma.charge.findMany({ where: { userId }, orderBy: { chargedAt: "asc" } }),
      prisma.priceHistory.findMany({ where: { userId }, orderBy: { effectiveAt: "asc" } }),
    ]);

  return {
    exportedAt: new Date().toISOString(),
    subscriptions: subscriptions.map((s) => ({
      name: s.name,
      provider: s.provider,
      website: s.website,
      description: s.description,
      amountMinor: s.amountMinor,
      amount: minorToDecimalString(s.amountMinor, s.currency),
      currency: s.currency,
      intervalCount: s.intervalCount,
      intervalUnit: s.intervalUnit,
      billingAnchor: s.billingAnchor.toISOString(),
      startDate: s.startDate.toISOString(),
      trialEndsAt: s.trialEndsAt?.toISOString() ?? null,
      status: s.status,
      notes: s.notes,
      tags: s.tags,
      category: s.category?.name ?? null,
      paymentMethod: s.paymentMethod?.name ?? null,
    })),
    categories: categories.map((c) => ({
      name: c.name,
      color: c.color,
      icon: c.icon,
      isDefault: c.isDefault,
    })),
    paymentMethods: paymentMethods.map((p) => ({
      name: p.name,
      type: p.type,
      brand: p.brand,
      last4: p.last4,
      expiryMonth: p.expiryMonth,
      expiryYear: p.expiryYear,
      isDefault: p.isDefault,
    })),
    charges: charges.map((c) => ({
      subscriptionName: null,
      subscriptionId: c.subscriptionId,
      amountMinor: c.amountMinor,
      currency: c.currency,
      chargedAt: c.chargedAt.toISOString(),
      note: c.note,
    })),
    priceHistory: priceHistory.map((p) => ({
      subscriptionId: p.subscriptionId,
      amountMinor: p.amountMinor,
      currency: p.currency,
      effectiveAt: p.effectiveAt.toISOString(),
    })),
  };
}

export async function listImportJobs(userId: string, limit = 10) {
  const prisma = await getDb();
  return prisma.importJob.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export interface CsvPreview {
  headers: string[];
  totalRows: number;
  validations: RowValidation[];
  validCount: number;
  duplicateCount: number;
  errorCount: number;
}

export async function previewCsvImport(
  userId: string,
  csvText: string,
  mapping: Record<string, ImportField | null>,
): Promise<CsvPreview> {
  const prisma = await getDb();
  const { headers, rawRows } = parseCsvWithHeaders(csvText);
  // parseCsvWithHeaders already consumed the header; rebuild raw rows w/o header.
  const all = parseCsv(csvText);
  const dataRows = all.slice(1);
  void rawRows;
  const mapped = mapCsvRows(headers, dataRows, mapping);
  const existing = await prisma.subscription.findMany({
    where: { userId },
    select: { name: true, amountMinor: true, currency: true },
  });
  const validations = validateImportRows(mapped, existing);
  return {
    headers,
    totalRows: validations.length,
    validations,
    validCount: validations.filter((v) => v.errors.length === 0).length,
    duplicateCount: validations.filter((v) => v.isDuplicate).length,
    errorCount: validations.filter((v) => v.errors.length > 0).length,
  };
}

export interface ImportResult {
  totalRows: number;
  importedRows: number;
  skippedRows: number;
  failedRows: number;
  errors: { rowNumber: number; errors: string[] }[];
  jobId: string;
}

async function resolveCategoryId(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  prisma: any,
  userId: string,
  name: string | null,
  cache: Map<string, string | null>,
): Promise<string | null> {
  if (!name) return null;
  const key = name.toLowerCase();
  if (cache.has(key)) return cache.get(key) ?? null;
  const existing = await prisma.category.findFirst({ where: { userId, name }, select: { id: true } });
  if (existing) {
    cache.set(key, existing.id);
    return existing.id;
  }
  const created = await prisma.category.create({
    data: { userId, name, color: "#6366f1" },
    select: { id: true },
  });
  cache.set(key, created.id);
  return created.id;
}

async function resolvePaymentMethodId(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  prisma: any,
  userId: string,
  name: string | null,
  cache: Map<string, string | null>,
): Promise<string | null> {
  if (!name) return null;
  const key = name.toLowerCase();
  if (cache.has(key)) return cache.get(key) ?? null;
  const existing = await prisma.paymentMethod.findFirst({
    where: { userId, name },
    select: { id: true },
  });
  if (existing) {
    cache.set(key, existing.id);
    return existing.id;
  }
  const created = await prisma.paymentMethod.create({
    data: { userId, name, type: "OTHER" },
    select: { id: true },
  });
  cache.set(key, created.id);
  return created.id;
}

export async function confirmCsvImport(
  userId: string,
  csvText: string,
  mapping: Record<string, ImportField | null>,
  opts: { skipDuplicates?: boolean } = {},
): Promise<ImportResult> {
  const prisma = await getDb();
  const skipDuplicates = opts.skipDuplicates ?? true;
  const job = await prisma.importJob.create({
    data: { userId, status: "PROCESSING", totalRows: 0 },
  });

  try {
    const preview = await previewCsvImport(userId, csvText, mapping);
    const categoryCache = new Map<string, string | null>();
    const paymentCache = new Map<string, string | null>();
    let importedRows = 0;
    let skippedRows = 0;
    const rowErrors: { rowNumber: number; errors: string[] }[] = [];

    for (const row of preview.validations) {
      if (row.errors.length > 0 || !row.data) {
        rowErrors.push({ rowNumber: row.rowNumber, errors: row.errors });
        continue;
      }
      if (row.isDuplicate && skipDuplicates) {
        skippedRows += 1;
        continue;
      }
      const categoryId = await resolveCategoryId(prisma, userId, row.data.categoryName, categoryCache);
      const paymentMethodId = await resolvePaymentMethodId(
        prisma,
        userId,
        row.data.paymentMethodName,
        paymentCache,
      );
      const created = await prisma.subscription.create({
        data: {
          userId,
          name: row.data.name,
          provider: row.data.provider,
          amountMinor: row.data.amountMinor,
          currency: row.data.currency,
          intervalCount: row.data.intervalCount,
          intervalUnit: row.data.intervalUnit,
          billingAnchor: new Date(row.data.billingAnchor),
          startDate: row.data.startDate ? new Date(row.data.startDate) : new Date(row.data.billingAnchor),
          trialEndsAt: row.data.trialEndsAt ? new Date(row.data.trialEndsAt) : null,
          status: row.data.status,
          notes: row.data.notes,
          tags: row.data.tags,
          categoryId,
          paymentMethodId,
        },
      });
      await prisma.priceHistory.create({
        data: {
          userId,
          subscriptionId: created.id,
          amountMinor: created.amountMinor,
          currency: created.currency,
          effectiveAt: created.startDate,
        },
      });
      importedRows += 1;
    }

    const failedRows = rowErrors.length;
    await prisma.importJob.update({
      where: { id: job.id },
      data: {
        status: "COMPLETED",
        totalRows: preview.totalRows,
        importedRows,
        failedRows,
        errorsJson: rowErrors.length > 0 ? rowErrors : undefined,
      },
    });
    // Best-effort activity log (mirrors dashboard label "import.completed").
    try {
      const { logActivity } = await import("./activity");
      await logActivity(userId, "import.completed", "import_job", job.id, {
        importedRows,
        totalRows: preview.totalRows,
      });
    } catch {
      // activity logging must never fail an import
    }
    return {
      totalRows: preview.totalRows,
      importedRows,
      skippedRows,
      failedRows,
      errors: rowErrors,
      jobId: job.id,
    };
  } catch (error) {
    await prisma.importJob.update({
      where: { id: job.id },
      data: { status: "FAILED" },
    }).catch(() => undefined);
    throw error;
  }
}

// ---------------------------------------------------------------------------
// JSON restore
// ---------------------------------------------------------------------------

const backupSubscriptionSchema = z.object({
  name: z.string().trim().min(1).max(120),
  provider: z.string().trim().max(120).optional().nullable(),
  website: z.string().trim().max(300).optional().nullable(),
  description: z.string().trim().max(2000).optional().nullable(),
  amountMinor: z.number().int().min(0).optional(),
  amount: z.string().trim().optional(),
  currency: z.string().trim().length(3).transform((v) => v.toUpperCase()).default("USD"),
  intervalCount: z.number().int().min(1).max(365).default(1),
  intervalUnit: z.enum(["WEEK", "MONTH", "QUARTER", "YEAR"]).default("MONTH"),
  billingAnchor: z.string().min(1),
  startDate: z.string().optional().nullable(),
  trialEndsAt: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "TRIAL", "PAUSED", "CANCELLED", "EXPIRED"]).default("ACTIVE"),
  notes: z.string().trim().max(2000).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  category: z.string().trim().max(60).optional().nullable(),
  categoryName: z.string().trim().max(60).optional().nullable(),
  paymentMethod: z.string().trim().max(80).optional().nullable(),
  paymentMethodName: z.string().trim().max(80).optional().nullable(),
  // NOTE: any userId in the backup is intentionally NOT in this schema —
  // unknown keys are stripped by zod, and ownership always comes from the
  // session user passed to restoreJsonBackup().
});

export const backupSchema = z.object({
  exportedAt: z.string().optional(),
  subscriptions: z.array(backupSubscriptionSchema).default([]),
  categories: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#6366f1"),
        icon: z.string().trim().max(40).optional().nullable(),
        isDefault: z.boolean().default(false),
      }),
    )
    .default([]),
  paymentMethods: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        type: z.enum(["CARD", "BANK", "PAYPAL", "OTHER"]).default("CARD"),
        brand: z.string().trim().max(40).optional().nullable(),
        last4: z.string().trim().optional().nullable(),
        expiryMonth: z.number().int().min(1).max(12).optional().nullable(),
        expiryYear: z.number().int().min(2024).max(2100).optional().nullable(),
        isDefault: z.boolean().default(false),
      }),
    )
    .default([]),
  charges: z.array(z.unknown()).default([]),
  priceHistory: z.array(z.unknown()).default([]),
});

export type BackupData = z.infer<typeof backupSchema>;

export interface RestoreResult {
  importedSubscriptions: number;
  skippedSubscriptions: number;
  importedCategories: number;
  importedPaymentMethods: number;
  errors: string[];
  jobId: string;
}

export async function restoreJsonBackup(
  userId: string,
  raw: unknown,
): Promise<RestoreResult> {
  const prisma = await getDb();
  const text = typeof raw === "string" ? raw : JSON.stringify(raw);
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(text);
  } catch {
    throw new Error("Backup file is not valid JSON");
  }
  const backup = backupSchema.parse(parsedJson);

  const job = await prisma.importJob.create({
    data: { userId, status: "PROCESSING", totalRows: backup.subscriptions.length },
  });

  const errors: string[] = [];
  let importedCategories = 0;
  let importedPaymentMethods = 0;
  let importedSubscriptions = 0;
  let skippedSubscriptions = 0;

  try {
    // Categories: reuse existing by name, create missing ones.
    const categoryCache = new Map<string, string | null>();
    for (const cat of backup.categories) {
      const before = categoryCache.get(cat.name.toLowerCase());
      if (before) continue;
      const id = await resolveCategoryId(prisma, userId, cat.name, categoryCache);
      if (id) {
        // resolveCategoryId creates with a default color; update if the
        // backup carried a specific color and the row was just created.
        const existing = await prisma.category.findFirst({
          where: { userId, name: cat.name },
          select: { id: true, color: true, isDefault: true },
        });
        if (existing && existing.color === "#6366f1" && cat.color !== "#6366f1") {
          await prisma.category.update({
            where: { id: existing.id },
            data: { color: cat.color, icon: cat.icon ?? null },
          });
        }
        importedCategories += 1;
      }
    }
    // Also seed the cache with names referenced by subscriptions.
    for (const sub of backup.subscriptions) {
      const catName = sub.category ?? sub.categoryName ?? null;
      if (catName) await resolveCategoryId(prisma, userId, catName, categoryCache);
    }

    // Payment methods: reuse by name, create missing ones.
    const paymentCache = new Map<string, string | null>();
    for (const pm of backup.paymentMethods) {
      const existing = await prisma.paymentMethod.findFirst({
        where: { userId, name: pm.name },
        select: { id: true },
      });
      if (existing) {
        paymentCache.set(pm.name.toLowerCase(), existing.id);
        continue;
      }
      const created = await prisma.paymentMethod.create({
        data: {
          userId,
          name: pm.name,
          type: pm.type,
          brand: pm.brand ?? null,
          last4: pm.last4 || null,
          expiryMonth: pm.expiryMonth ?? null,
          expiryYear: pm.expiryYear ?? null,
          isDefault: pm.isDefault,
        },
        select: { id: true },
      });
      paymentCache.set(pm.name.toLowerCase(), created.id);
      importedPaymentMethods += 1;
    }

    const existingSubs = await prisma.subscription.findMany({
      where: { userId },
      select: { name: true, amountMinor: true, currency: true },
    });
    const existingKeys = new Set(
      existingSubs.map((s) => duplicateKey(s.name, s.amountMinor, s.currency)),
    );

    for (const sub of backup.subscriptions) {
      let amountMinor = sub.amountMinor;
      if (amountMinor === undefined) {
        if (sub.amount) amountMinor = parseMoneyToMinor(sub.amount, sub.currency) ?? undefined;
      }
      if (amountMinor === undefined || amountMinor === null) {
        errors.push(`"${sub.name}": missing or invalid amount`);
        skippedSubscriptions += 1;
        continue;
      }
      if (existingKeys.has(duplicateKey(sub.name, amountMinor, sub.currency))) {
        skippedSubscriptions += 1;
        continue;
      }
      const anchorDate = new Date(sub.billingAnchor);
      if (Number.isNaN(anchorDate.getTime())) {
        errors.push(`"${sub.name}": invalid billing date`);
        skippedSubscriptions += 1;
        continue;
      }
      const catName = sub.category ?? sub.categoryName ?? null;
      const pmName = sub.paymentMethod ?? sub.paymentMethodName ?? null;
      const categoryId = await resolveCategoryId(prisma, userId, catName, categoryCache);
      const paymentMethodId = await resolvePaymentMethodId(prisma, userId, pmName, paymentCache);

      const created = await prisma.subscription.create({
        data: {
          userId,
          name: sub.name,
          provider: sub.provider ?? null,
          website: sub.website ?? null,
          description: sub.description ?? null,
          amountMinor,
          currency: sub.currency,
          intervalCount: sub.intervalCount,
          intervalUnit: sub.intervalUnit,
          billingAnchor: anchorDate,
          startDate: sub.startDate ? new Date(sub.startDate) : anchorDate,
          trialEndsAt: sub.trialEndsAt ? new Date(sub.trialEndsAt) : null,
          status: sub.status,
          notes: sub.notes ?? null,
          tags: sub.tags,
          categoryId,
          paymentMethodId,
        },
      });
      await prisma.priceHistory.create({
        data: {
          userId,
          subscriptionId: created.id,
          amountMinor: created.amountMinor,
          currency: created.currency,
          effectiveAt: created.startDate,
        },
      });
      existingKeys.add(duplicateKey(sub.name, amountMinor, sub.currency));
      importedSubscriptions += 1;
    }

    await prisma.importJob.update({
      where: { id: job.id },
      data: {
        status: "COMPLETED",
        totalRows: backup.subscriptions.length,
        importedRows: importedSubscriptions,
        failedRows: skippedSubscriptions,
        errorsJson: errors.length > 0 ? errors : undefined,
      },
    });
    try {
      const { logActivity } = await import("./activity");
      await logActivity(userId, "import.completed", "import_job", job.id, {
        importedRows: importedSubscriptions,
        totalRows: backup.subscriptions.length,
      });
    } catch {
      // ignore
    }
    return {
      importedSubscriptions,
      skippedSubscriptions,
      importedCategories,
      importedPaymentMethods,
      errors,
      jobId: job.id,
    };
  } catch (error) {
    await prisma.importJob
      .update({ where: { id: job.id }, data: { status: "FAILED" } })
      .catch(() => undefined);
    throw error;
  }
}
