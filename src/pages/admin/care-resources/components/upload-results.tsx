import { ChartNoAxesCombined, CircleCheck, CircleX, Download, SkipForward } from "lucide-react";

import { StatCard } from "@/components/common/StatCard";
import { Button } from "@/components/ui/button";
import { SimpleTable } from "@/components/ui/data-table";
import { generateErrorReport, type UploadError } from "@/services/bulkUploadService";

import { errorColumns } from "../columns";
import { download } from "../utils";

const STATS = [
  { key: "successful", label: "Successful", icon: CircleCheck },
  { key: "failed", label: "Failed", icon: CircleX },
  { key: "skipped", label: "Skipped", icon: SkipForward },
  { key: "total", label: "Total", icon: ChartNoAxesCombined },
] as const;

export function UploadResults({
  results,
}: {
  results: Record<(typeof STATS)[number]["key"], number> & { errors: UploadError[] };
}) {
  const downloadErrors = () => {
    if (!results.errors.length) return;
    const url = URL.createObjectURL(
      new Blob([generateErrorReport(results.errors)], { type: "text/csv" }),
    );
    download(url, "care-resources-errors.csv");
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mt-8 border-t border-border pt-8">
      <h3 className="mb-6 text-xl font-semibold text-foreground">Upload results</h3>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map((st) => (
          <StatCard key={st.key} icon={st.icon} label={st.label} value={results[st.key]} />
        ))}
      </div>

      {results.errors.length > 0 && (
        <div className="mt-8 rounded-xl border border-destructive/40 bg-destructive/5 p-4 sm:p-6">
          <div className="mb-4 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <h4 className="font-semibold text-destructive">Errors ({results.errors.length})</h4>
            <Button type="button" variant="outline" size="sm" onClick={downloadErrors}>
              <Download aria-hidden="true" />
              Download error report
            </Button>
          </div>

          <div className="rounded-lg bg-card">
            <SimpleTable columns={errorColumns} data={results.errors.slice(0, 10)} />
            {results.errors.length > 10 && (
              <p className="mt-4 p-2 text-center text-sm text-muted-foreground">
                Showing first 10 errors. Download full report for all {results.errors.length}{" "}
                errors.
              </p>
            )}
          </div>
        </div>
      )}

      {results.successful > 0 && (
        <div className="my-6 flex items-center justify-center gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4 text-center font-semibold text-foreground">
          <CircleCheck aria-hidden="true" className="size-5 text-primary" />
          Successfully uploaded {results.successful} resource
          {results.successful !== 1 ? "s" : ""}!
        </div>
      )}
    </div>
  );
}
