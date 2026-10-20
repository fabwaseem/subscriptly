"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileJson, Upload } from "@/components/icons";
import { toast } from "sonner";
import { errorMessage } from "@/lib/error-messages";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { restoreJsonBackupAction } from "@/app/app/import-export/actions";

export function JsonRestore() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [jsonText, setJsonText] = useState("");
  const [result, setResult] = useState<string | null>(null);

  function onFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => setJsonText(String(reader.result ?? ""));
    reader.onerror = () => toast.error("Could not read that file");
    reader.readAsText(file);
  }

  function restore() {
    startTransition(async () => {
      try {
        const res = await restoreJsonBackupAction(jsonText);
        const summary =
          `${res.importedSubscriptions} subscription(s) restored, ${res.skippedSubscriptions} skipped ` +
          `(duplicates or invalid), ${res.importedCategories} new categories, ${res.importedPaymentMethods} new payment methods.` +
          (res.errors.length > 0 ? ` Issues: ${res.errors.join("; ")}` : "");
        setResult(summary);
        toast.success("Backup restored");
        router.refresh();
      } catch (error) {
        toast.error(errorMessage(error, "Restore failed — check the backup format"));
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileJson className="size-4" /> Restore from JSON backup
        </CardTitle>
        <CardDescription>
          Paste or upload a Subscriptly backup. Categories and payment methods are reused by name
          when they already exist, and subscriptions that already exist (same name + amount) are skipped.
          Everything is restored under your account.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Textarea
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          rows={6}
          placeholder='{"exportedAt": "…", "subscriptions": […], "categories": […]}'
          className="font-mono text-xs"
        />
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFile(file);
            }}
          />
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="mr-1 size-4" /> Upload backup
          </Button>
          <Button onClick={restore} disabled={pending || !jsonText.trim()}>
            {pending ? "Restoring…" : "Restore backup"}
          </Button>
        </div>
        {result && <p className="rounded-lg bg-muted px-3 py-2 text-sm">{result}</p>}
      </CardContent>
    </Card>
  );
}
