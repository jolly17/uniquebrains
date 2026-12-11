import { useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import { ChartNoAxesCombined, CircleCheck, CircleX, Download, FileSpreadsheet, SkipForward, Upload } from "lucide-react";

import { ADMIN_CARD, PageHeader } from "@/components/admin/AdminUI";
import { StatCard } from "@/components/common/StatCard";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/AuthContext";
import { MILESTONES } from "@/data/milestones";
import { cn } from "@/lib/utils";
import { bulkUploadResources, generateErrorReport } from "@/services/bulkUploadService";

type UploadError = { row: number; name: string; address: string; error: string };
type Results = {
  successful: number;
  failed: number;
  skipped: number;
  total: number;
  errors: UploadError[];
};

const STATS = [
  { key: "successful", label: "Successful", icon: CircleCheck },
  { key: "failed", label: "Failed", icon: CircleX },
  { key: "skipped", label: "Skipped", icon: SkipForward },
  { key: "total", label: "Total", icon: ChartNoAxesCombined },
] as const;

const CARD = cn(ADMIN_CARD, "p-4 sm:p-8");

function download(href: string, name: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export default function AdminCareResources() {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [results, setResults] = useState<Results | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const clearFile = () => {
    setFile(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const pick = (f: File) => {
    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
    if (!["csv", "xlsx", "xls"].includes(ext)) {
      toast.warning("Please upload a CSV or Excel file (.csv, .xlsx, .xls)");
      return;
    }
    setFile(f);
    setResults(null);
  };

  const onDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (!uploading && e.dataTransfer.files?.[0]) pick(e.dataTransfer.files[0]);
  };

  const upload = async () => {
    if (!file) return toast.warning("Please select a file first");
    setUploading(true);
    setProgress({ current: 0, total: 0 });
    setResults(null);
    try {
      setResults(
        (await bulkUploadResources(file, user!, (current: number, total: number) =>
          setProgress({ current, total }),
        )) as Results,
      );
      clearFile();
    } catch (err) {
      toast.error(`Upload failed: ${(err as Error).message}`);
    } finally {
      setUploading(false);
    }
  };

  const downloadErrors = () => {
    if (!results?.errors.length) return;
    const url = URL.createObjectURL(
      new Blob([generateErrorReport(results.errors)], { type: "text/csv" }),
    );
    download(url, "care-resources-errors.csv");
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto w-full max-w-page">
      <PageHeader
        title="Care resources management"
        subtitle="Upload and manage care roadmap resources"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr] lg:gap-8">
        <div className={CARD}>
          <h2 className="mb-6 text-2xl font-bold">Bulk upload resources</h2>

          <div className="mb-8 rounded-xl bg-muted p-4 sm:p-6">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
              <FileSpreadsheet aria-hidden="true" className="size-5" />
              Instructions
            </h3>
            <ol className="mt-4 mr-0 mb-6 ml-6 p-0 text-muted-foreground [&>li]:mb-2">
              <li>Download the CSV template below</li>
              <li>Fill in resource details (coordinates will be auto-generated from addresses)</li>
              <li>Upload the completed file</li>
              <li>Review results and fix any errors</li>
            </ol>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                download("/templates/care-resources-template.csv", "care-resources-template.csv")
              }
            >
              <Download aria-hidden="true" />
              Download CSV template
            </Button>
          </div>

          <div
            onDragEnter={onDrag}
            onDragLeave={onDrag}
            onDragOver={onDrag}
            onDrop={onDrop}
            role="button"
            tabIndex={uploading ? -1 : 0}
            aria-label="Choose a care resources CSV or Excel file"
            aria-disabled={uploading}
            onClick={() => !uploading && inputRef.current?.click()}
            onKeyDown={(e) => {
              if (!uploading && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            className={cn(
              "mb-6 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors focus-visible:ring-2 sm:p-12 focus-visible:ring-ring focus-visible:outline-none",
              file
                ? "border-primary bg-primary/10"
                : dragActive
                  ? "border-primary bg-primary/10"
                  : "cursor-pointer border-border bg-muted/40 hover:border-primary hover:bg-muted",
              uploading && "cursor-not-allowed opacity-60",
            )}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              disabled={uploading}
              onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])}
              className="hidden"
            />

            {file ? (
              <div className="mx-auto flex w-fit max-w-full items-center gap-4 rounded-xl border border-border bg-card px-5 py-4 text-left">
                <FileSpreadsheet aria-hidden="true" className="size-8 text-primary" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold break-all text-foreground">
                    {file.name}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <Upload aria-hidden="true" className="mb-2 size-10 text-primary" />
                <p>Drag & drop your CSV or Excel file here</p>
                <p className="text-sm">or click to browse</p>
                <p className="text-sm">Supports: .csv, .xlsx, .xls</p>
              </div>
            )}
          </div>

          {file && !uploading && (
            <div className="flex flex-col justify-center gap-3 sm:flex-row">
              <Button type="button" onClick={upload}>
                <Upload aria-hidden="true" />
                Upload resources
              </Button>
              <Button type="button" variant="outline" onClick={clearFile}>
                Clear
              </Button>
            </div>
          )}

          {uploading && (
            <div className="mt-6 rounded-xl bg-muted p-4 sm:p-6">
              <div className="mb-3 flex items-center justify-between font-semibold text-foreground">
                <span>Uploading resources...</span>
                <span>
                  {progress.current} / {progress.total}
                </span>
              </div>
              <Progress
                className="mb-3"
                value={progress.total ? (progress.current / progress.total) * 100 : 0}
                aria-label="Upload progress"
              />
              <p className="text-center text-sm text-muted-foreground">
                This may take 1-2 seconds per resource for geocoding
              </p>
            </div>
          )}

          {results && (
            <div className="mt-8 border-t border-border pt-8">
              <h3 className="mb-6 text-xl font-semibold text-foreground">Upload results
              </h3>

              <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {STATS.map((st) => (
                  <StatCard key={st.key} icon={st.icon} label={st.label} value={results[st.key]} />
                ))}
              </div>

              {results.errors.length > 0 && (
                <div className="mt-8 rounded-xl border border-destructive/40 bg-destructive/5 p-4 sm:p-6">
                  <div className="mb-4 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                    <h4 className="font-semibold text-destructive">
                      Errors ({results.errors.length})
                    </h4>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={downloadErrors}
                    >
                      <Download aria-hidden="true" />
                      Download error report
                    </Button>
                  </div>

                  <div className="rounded-lg bg-card">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {["Row", "Name", "Address", "Error"].map((h) => (
                            <TableHead key={h} className="bg-muted px-3 font-semibold">
                              {h}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {results.errors.slice(0, 10).map((e, i) => (
                          <TableRow key={i}>
                            <TableCell className="px-3">{e.row}</TableCell>
                            <TableCell className="px-3">{e.name}</TableCell>
                            <TableCell className="px-3">{e.address}</TableCell>
                            <TableCell className="px-3 whitespace-normal text-destructive">
                              {e.error}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {results.errors.length > 10 && (
                      <p className="mt-4 p-2 text-center text-sm text-muted-foreground">
                        Showing first 10 errors. Download full report for all{" "}
                        {results.errors.length} errors.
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
          )}
        </div>

        <div
          className={cn(
            CARD,
            "h-fit lg:sticky lg:top-6",
            "[&_h4]:mt-6 [&_h4]:mb-2 [&_h4]:font-semibold [&_h4]:text-foreground",
            "[&_li]:mb-1 [&_p]:my-2 [&_p]:leading-relaxed [&_p]:text-muted-foreground [&_ul]:mt-2 [&_ul]:ml-6 [&_ul]:list-disc [&_ul]:text-muted-foreground",
          )}
        >
          <h3 className="mb-4 text-xl font-semibold text-foreground">
            About geocoding
          </h3>
          <p>
            You don&apos;t need to provide coordinates! The system automatically converts addresses
            to coordinates using geocoding services.
          </p>

          <h4>Required fields</h4>
          <ul>
            <li>
              <strong>milestone</strong> - Resource category (see valid milestones below)
            </li>
            <li>
              <strong>name</strong> - Resource name
            </li>
            <li>
              <strong>address</strong> - Street address (or &quot;Online&quot; for virtual services)
            </li>
            <li>City</li>
            <li>State/Province</li>
            <li>Postal code</li>
            <li>Country (2-letter code: US, IN, GB, etc.)</li>
          </ul>

          <h4>Online services</h4>
          <p>For virtual/online services with no physical location:</p>
          <ul>
            <li>Set address to &quot;Online&quot; or &quot;Virtual&quot;</li>
            <li>Provide the country code</li>
            <li>Leave city, state, zip_code empty</li>
          </ul>
          <h4>Geocoding provider</h4>
          <p>
            <strong>Nominatim (OpenStreetMap)</strong> - Free, no API key needed
          </p>
          <p className="text-sm italic">
            Rate limit: 1 request/second. Large uploads may take a few minutes.
          </p>

          <h4>Valid milestones</h4>
          <ul>
            {MILESTONES.map((m: { id: string; title: string }) => (
              <li key={m.id}>
                {m.id} - {m.title}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
