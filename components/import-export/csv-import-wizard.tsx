"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CircleAlert, Copy, Upload } from "@/components/icons";
import { toast } from "sonner";
import { errorMessage } from "@/lib/error-messages";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { CardHeading } from "@/components/signature";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { parseCsv } from "@/lib/csv";
import { autoGuessMapping, IMPORT_FIELDS, IMPORT_FIELD_LABELS } from "@/lib/import-fields";
import type { CsvPreview, ImportField } from "@/lib/import-fields";
import {
  confirmCsvImportAction,
  previewCsvImportAction,
} from "@/app/app/import-export/actions";

const IGNORE = "__ignore";

export function CsvImportWizard() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [csvText, setCsvText] = useState("");
  const [mapping, setMapping] = useState<Record<string, ImportField | null>>({});
  const [preview, setPreview] = useState<CsvPreview | null>(null);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [done, setDone] = useState<{ importedRows: number; skippedRows: number; failedRows: number } | null>(null);

  const headers = useMemo(() => {
    if (!csvText.trim()) return [] as string[];
    try {
      const rows = parseCsv(csvText);
      return rows[0] ?? [];
    } catch {
      return [] as string[];
    }
  }, [csvText]);

  function onFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result ?? ""));
    reader.onerror = () => toast.error("Could not read that file");
    reader.readAsText(file);
  }

  function goToMapping() {
    if (!csvText.trim() || headers.length === 0) {
      toast.error("Paste or upload a CSV with a header row first");
      return;
    }
    setMapping(autoGuessMapping(headers));
    setPreview(null);
    setStep(2);
  }

  function loadPreview() {
    startTransition(async () => {
      try {
        const result = await previewCsvImportAction(csvText, mapping);
        setPreview(result);
        setStep(3);
      } catch (error) {
        toast.error(errorMessage(error, "Could not preview this CSV"));
      }
    });
  }

  function confirmImport() {
    startTransition(async () => {
      try {
        const result = await confirmCsvImportAction(csvText, mapping, skipDuplicates);
        setDone({
          importedRows: result.importedRows,
          skippedRows: result.skippedRows,
          failedRows: result.failedRows,
        });
        toast.success(`Imported ${result.importedRows} subscription(s)`);
        router.refresh();
      } catch (error) {
        toast.error(errorMessage(error, "Import failed"));
      }
    });
  }

  function reset() {
    setStep(1);
    setCsvText("");
    setMapping({});
    setPreview(null);
    setDone(null);
  }

  return (
    <Card>
      <CardHeader>
        <CardHeading
          icon={Upload}
          title="Import subscriptions from CSV"
          description={`Step ${step} of 3 — ${step === 1 ? "paste or upload your CSV" : step === 2 ? "match columns to fields" : "review the preview, then confirm"}. Rows are validated before anything is saved, and imports are always recorded under your account.`}
        />
        <div className="flex gap-1.5 pt-1" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={cn("h-1 flex-1 rounded-full transition-colors", n <= step ? "bg-primary" : "bg-muted")}
            />
          ))}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {done ? (
          <div className="rounded-xl border border-primary/25 bg-primary/[0.07] px-4 py-3 text-sm">
            <p className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="size-4 text-primary" /> Import complete
            </p>
            <p className="mt-1 text-muted-foreground">
              {done.importedRows} imported · {done.skippedRows} skipped as duplicates · {done.failedRows} failed validation.
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={reset}>
              Import another file
            </Button>
          </div>
        ) : step === 1 ? (
          <>
            <Textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              rows={8}
              placeholder={"name,amount,currency,billingAnchor,status,category\nNetflix,15.99,USD,2026-11-01,ACTIVE,Streaming"}
              className="font-mono text-xs"
            />
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv,text/plain"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onFile(file);
                }}
              />
              <Button variant="outline" onClick={() => fileRef.current?.click()}>
                <Upload className="mr-1 size-4" /> Upload .csv file
              </Button>
              <Button onClick={goToMapping} disabled={!csvText.trim()}>
                Continue to column mapping →
              </Button>
            </div>
          </>
        ) : step === 2 ? (
          <>
            <div className="space-y-2">
              {headers.map((header) => (
                <div key={header} className="flex items-center gap-3">
                  <span className="w-48 truncate font-mono text-sm">{header}</span>
                  <Select
                    value={mapping[header] ?? IGNORE}
                    onValueChange={(v) =>
                      setMapping((prev) => ({
                        ...prev,
                        [header]: v === IGNORE ? null : (v as ImportField),
                      }))
                    }
                  >
                    <SelectTrigger className="w-64">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={IGNORE}>— Ignore column —</SelectItem>
                      {IMPORT_FIELDS.map((field) => (
                        <SelectItem key={field} value={field}>
                          {IMPORT_FIELD_LABELS[field]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setStep(1)}>← Back</Button>
              <Button onClick={loadPreview} disabled={pending}>
                {pending ? "Validating…" : "Preview import →"}
              </Button>
            </div>
          </>
        ) : (
          <>
            {preview && (
              <>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">{preview.totalRows} rows</Badge>
                  <Badge variant="secondary">{preview.validCount} valid</Badge>
                  {preview.errorCount > 0 && <Badge variant="destructive">{preview.errorCount} with errors</Badge>}
                  {preview.duplicateCount > 0 && (
                    <Badge variant="outline">{preview.duplicateCount} duplicate(s)</Badge>
                  )}
                </div>
                <div className="max-h-80 overflow-auto rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Row</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {preview.validations.map((row) => (
                        <TableRow key={row.rowNumber}>
                          <TableCell>{row.rowNumber}</TableCell>
                          <TableCell>
                            <span className="font-medium">{row.data?.name ?? row.raw.name ?? "—"}</span>
                            {row.isDuplicate && (
                              <Badge variant="outline" className="ml-2">
                                <Copy className="mr-1 size-3" /> duplicate
                              </Badge>
                            )}
                            {row.errors.length > 0 && (
                              <span className="mt-1 flex items-start gap-1 text-xs text-destructive">
                                <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
                                {row.errors.join("; ")}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {row.data ? `${row.data.amount} ${row.data.currency}` : (row.raw.amount ?? "—")}
                          </TableCell>
                          <TableCell>
                            {row.errors.length > 0 ? (
                              <span className="text-destructive">Invalid</span>
                            ) : row.isDuplicate && skipDuplicates ? (
                              "Will skip"
                            ) : (
                              "Will import"
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={skipDuplicates}
                    onCheckedChange={(v) => setSkipDuplicates(v === true)}
                  />
                  <Label>Skip duplicates (same name + amount + currency as an existing subscription)</Label>
                </label>
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setStep(2)}>← Back</Button>
                  <Button onClick={confirmImport} disabled={pending || preview.validCount === 0}>
                    {pending ? "Importing…" : `Confirm import (${preview.validCount} valid rows)`}
                  </Button>
                </div>
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
