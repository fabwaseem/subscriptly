"use client";

import { useTransition } from "react";
import { Download, FileJson, FileSpreadsheet } from "@/components/icons";
import { toast } from "sonner";
import { errorMessage } from "@/lib/error-messages";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  exportCsvDownloadAction,
  exportJsonBackupAction,
} from "@/app/app/import-export/actions";

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExportPanel() {
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ filename: string; content: string }>, type: string, label: string) {
    startTransition(async () => {
      try {
        const file = await action();
        download(file.filename, file.content, type);
        toast.success(`${label} downloaded`);
      } catch (error) {
        toast.error(errorMessage(error, "Export failed"));
      }
    });
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="size-4" /> CSV export
          </CardTitle>
          <CardDescription>
            All subscriptions as a spreadsheet-friendly CSV: name, amount, currency, billing
            schedule, status, category, payment method, tags and notes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            disabled={pending}
            onClick={() => run(exportCsvDownloadAction, "text/csv;charset=utf-8", "CSV")}
          >
            <Download className="mr-1 size-4" /> Download CSV
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileJson className="size-4" /> JSON backup
          </CardTitle>
          <CardDescription>
            Full backup — subscriptions, categories, payment methods, charges and price history —
            in one JSON file you can restore later on this page.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => run(exportJsonBackupAction, "application/json", "Backup")}
          >
            <Download className="mr-1 size-4" /> Download backup
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
