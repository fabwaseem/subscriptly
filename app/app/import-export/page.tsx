import { format } from "date-fns";
import { ArrowUpDown, Clock, Download, Upload } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { CardHeading, IconTile } from "@/components/signature";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { CsvImportWizard } from "@/components/import-export/csv-import-wizard";
import { ExportPanel } from "@/components/import-export/export-panel";
import { JsonRestore } from "@/components/import-export/json-restore";
import { requireUser } from "@/lib/session";
import * as importExport from "@/lib/services/import-export";

export const metadata = { title: "Import & export" };

export default async function ImportExportPage() {
  const user = await requireUser();
  const jobs = await importExport.listImportJobs(user.id, 8);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        icon={ArrowUpDown}
        title="Import & export"
        description="Your data, in and out. Exports are generated from your account only; imports are always saved under your account, whatever the file says."
      />

      <section className="space-y-3">
        <h2 className="flex items-center gap-3 font-display text-lg font-semibold tracking-[-0.01em]">
          <IconTile icon={Download} size="sm" /> Export
        </h2>
        <ExportPanel />
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-3 font-display text-lg font-semibold tracking-[-0.01em]">
          <IconTile icon={Upload} size="sm" /> Import
        </h2>
        <CsvImportWizard />
        <JsonRestore />
      </section>

      {jobs.length > 0 && (
        <Card>
          <CardHeader>
            <CardHeading icon={Clock} title="Recent imports" />
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {jobs.map((job) => (
                <li key={job.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    {format(job.createdAt, "MMM d, yyyy · h:mm a")}
                    <span className="text-muted-foreground">
                      {" "}— {job.importedRows}/{job.totalRows} rows imported
                      {job.failedRows > 0 ? `, ${job.failedRows} failed` : ""}
                    </span>
                  </span>
                  <Badge variant={job.status === "COMPLETED" ? "secondary" : job.status === "FAILED" ? "destructive" : "outline"}>
                    {job.status.toLowerCase()}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
