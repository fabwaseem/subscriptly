"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import * as importExport from "@/lib/services/import-export";

function stamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function exportCsvDownloadAction(): Promise<{ filename: string; content: string }> {
  const user = await requireUser();
  const content = await importExport.exportSubscriptionsCsv(user.id);
  return { filename: `subscriptly-subscriptions-${stamp()}.csv`, content };
}

export async function exportJsonBackupAction(): Promise<{ filename: string; content: string }> {
  const user = await requireUser();
  const backup = await importExport.buildJsonBackup(user.id);
  return {
    filename: `subscriptly-backup-${stamp()}.json`,
    content: JSON.stringify(backup, null, 2),
  };
}

function sanitizeMapping(
  mapping: Record<string, string | null>,
): Record<string, importExport.ImportField | null> {
  const out: Record<string, importExport.ImportField | null> = {};
  for (const [header, field] of Object.entries(mapping)) {
    if (field && (importExport.IMPORT_FIELDS as readonly string[]).includes(field)) {
      out[header] = field as importExport.ImportField;
    } else {
      out[header] = null;
    }
  }
  return out;
}

export async function previewCsvImportAction(
  csvText: string,
  mapping: Record<string, string | null>,
): Promise<importExport.CsvPreview> {
  const user = await requireUser();
  return importExport.previewCsvImport(user.id, csvText, sanitizeMapping(mapping));
}

export async function confirmCsvImportAction(
  csvText: string,
  mapping: Record<string, string | null>,
  skipDuplicates = true,
): Promise<importExport.ImportResult> {
  const user = await requireUser();
  const result = await importExport.confirmCsvImport(
    user.id,
    csvText,
    sanitizeMapping(mapping),
    { skipDuplicates },
  );
  revalidatePath("/app/subscriptions");
  revalidatePath("/app");
  return result;
}

export async function restoreJsonBackupAction(
  jsonText: string,
): Promise<importExport.RestoreResult> {
  const user = await requireUser();
  const result = await importExport.restoreJsonBackup(user.id, jsonText);
  revalidatePath("/app/subscriptions");
  revalidatePath("/app");
  return result;
}
