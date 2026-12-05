import {
  ChartBar,
  CheckCircle,
  FileText,
  SkipForward,
  UploadSimple,
  Warning,
  XCircle,
} from "@phosphor-icons/react";
import { useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/admin/AdminUI";
import { useAuth } from "@/context/AuthContext";
import { MILESTONES } from "@/data/milestones";
import { Button } from "@/components/ui/button";
import { BTN_LIP, NOTE, SHEET } from "@/lib/styles";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  {
    key: "successful",
    label: "Successful",
    icon: CheckCircle,
    tone: "bg-(--color-success-light) border-(--color-success)",
  },
  {
    key: "failed",
    label: "Failed",
    icon: XCircle,
    tone: "bg-(--color-danger-light) border-(--danger)",
  },
  {
    key: "skipped",
    label: "Skipped",
    icon: SkipForward,
    tone: "bg-(--color-warning-light) border-(--color-warning)",
  },
  { key: "total", label: "Total", icon: ChartBar, tone: "bg-(--brand-tint) border-(--brand)" },
] as const;

const CARD = `${SHEET} p-6 max-sm:p-5`;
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
    if (e.dataTransfer.files?.[0]) pick(e.dataTransfer.files[0]);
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
    <div>
      <PageHeader
        title="Care Resources Management"
        subtitle="Upload and manage care roadmap resources"
      />

      <div className="grid grid-cols-[2fr_1fr] gap-6 max-lg:grid-cols-1">
        <div className={CARD}>
          <h2 className="m-0 mb-4 text-[1.5rem] text-(--ink)">Bulk Upload Resources</h2>

          <div className="mb-6 flex flex-col items-start gap-3 rounded-lg bg-(--surface-2) p-5">
            <h3 className="m-0 text-[1.1rem] text-(--ink)">Instructions</h3>
            <ol className="m-0 ml-6 p-0 text-(--muted-ink) [&>li]:mb-2">
              <li>Download the CSV template below</li>
              <li>Fill in resource details (coordinates will be auto-generated from addresses)</li>
              <li>Upload the completed file</li>
              <li>Review results and fix any errors</li>
            </ol>
            <Button
              className={cn(BTN_LIP.outline, BTN_LIP.sm)}
              variant="outline"
              size="sm"
              onClick={() =>
                download("/templates/care-resources-template.csv", "care-resources-template.csv")
              }
            >
              Download CSV Template
            </Button>
          </div>

          <div
            onDragEnter={onDrag}
            onDragLeave={onDrag}
            onDragOver={onDrag}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={cn(
              "mb-6 cursor-pointer rounded-xl border-2 border-dashed p-12 text-center transition-colors duration-300 max-sm:px-4 max-sm:py-8",
              file
                ? "border-(--color-success) bg-(--color-success-light)"
                : dragActive
                  ? "border-(--brand) bg-(--brand-tint)"
                  : "border-(--line) bg-(--surface-2) hover:border-(--brand)",
            )}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])}
              className="hidden"
            />

            {file ? (
              <div className={cn(SHEET, "flex items-center gap-4 px-5 py-4")}>
                <FileText weight="duotone" size={20} />
                <div>
                  <p className="m-0 text-[0.95rem] font-semibold text-(--ink)">{file.name}</p>
                  <p className="m-0 mt-1 text-[0.9rem] text-(--muted-ink)">
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 [&>p]:m-0 [&>p]:text-(--muted-ink)">
                <UploadSimple weight="duotone" size={20} className="mb-2" />
                <p>Drag & drop your CSV or Excel file here</p>
                <p className="text-[0.9rem]">or click to browse</p>
                <p className="text-[0.85rem]">Supports: .csv, .xlsx, .xls</p>
              </div>
            )}
          </div>

          {file && !uploading && (
            <div className="flex items-center justify-center gap-3 max-sm:flex-col">
              <Button className={cn(BTN_LIP.default)} onClick={upload}>
                Upload Resources
              </Button>
              <Button className={cn(BTN_LIP.outline)} variant="outline" onClick={clearFile}>
                Clear
              </Button>
            </div>
          )}

          {uploading && (
            <div className="mt-6 rounded-lg bg-(--surface-2) p-6">
              <div className="mb-3 flex items-center justify-between font-semibold text-(--ink)">
                <span>Uploading resources...</span>
                <span>
                  {progress.current} / {progress.total}
                </span>
              </div>
              <Progress
                value={progress.total ? (progress.current / progress.total) * 100 : 0}
                className="mb-3"
              />
              <p className="m-0 text-center text-[0.85rem] text-(--muted-ink)">
                This may take 1-2 seconds per resource for geocoding
              </p>
            </div>
          )}

          {results && (
            <div className="mt-6 border-t border-(--line) pt-6">
              <h3 className="m-0 mb-4 text-[1.3rem] text-(--ink)">Upload Results</h3>

              <div className="mb-6 grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1">
                {STATS.map((s) => (
                  <div key={s.key} className={cn(SHEET, "flex items-center gap-4 p-6", s.tone)}>
                    <span className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-(--sec-tint) text-(--sec) max-md:size-12">
                      <s.icon weight="duotone" size={20} />
                    </span>
                    <div>
                      <p className="m-0 text-[1.8rem] font-bold text-(--ink) max-md:text-[2rem]">
                        {results[s.key]}
                      </p>
                      <p className="m-0 mt-1 text-[0.9rem] font-medium text-(--muted-ink) max-md:text-[12px]">
                        {s.label}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {results.errors.length > 0 && (
                <div className={cn(NOTE, "mt-6 bg-(--color-danger-light) p-4")}>
                  <div className="mb-3 flex items-center justify-between gap-3 max-sm:flex-col max-sm:items-start">
                    <h4 className="m-0 flex items-center gap-1.5 text-(--danger)">
                      <Warning weight="duotone" size={20} />
                      Errors ({results.errors.length})
                    </h4>
                    <Button
                      className={cn(BTN_LIP.outline, BTN_LIP.sm)}
                      variant="outline"
                      size="sm"
                      onClick={downloadErrors}
                    >
                      Download Error Report
                    </Button>
                  </div>

                  <div className="overflow-x-auto">
                    <Table className="bg-(--surface)">
                      <TableHeader>
                        <TableRow>
                          {["Row", "Name", "Address", "Error"].map((h) => (
                            <TableHead key={h} className="px-3 py-2">
                              {h}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {results.errors.slice(0, 10).map((e, i) => (
                          <TableRow key={i}>
                            <TableCell className="px-3 py-2">{e.row}</TableCell>
                            <TableCell className="px-3 py-2">{e.name}</TableCell>
                            <TableCell className="px-3 py-2">{e.address}</TableCell>
                            <TableCell className="px-3 py-2 whitespace-normal text-(--danger)">
                              {e.error}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {results.errors.length > 10 && (
                      <p className="m-0 mt-4 text-center text-[0.85rem] text-(--muted-ink)">
                        Showing first 10 errors. Download full report for all{" "}
                        {results.errors.length} errors.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {results.successful > 0 && (
                <div className="mt-6 text-center font-semibold text-(--ink)">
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
            "sticky top-6 h-fit max-lg:static",
            "[&_h4]:mx-0 [&_h4]:mt-6 [&_h4]:mb-2 [&_h4]:text-[1rem] [&_h4]:font-bold [&_h4]:text-(--ink)",
            "[&_li]:mb-1 [&_p]:my-2 [&_p]:leading-[1.6] [&_p]:text-(--muted-ink) [&_ul]:mt-2 [&_ul]:mr-0 [&_ul]:mb-0 [&_ul]:ml-6 [&_ul]:p-0 [&_ul]:text-(--muted-ink)",
          )}
        >
          <h3 className="m-0 mb-4 text-[1.2rem] text-(--ink)">About Geocoding</h3>
          <p>
            You don&apos;t need to provide coordinates! The system automatically converts addresses
            to coordinates using geocoding services.
          </p>

          <h4>Required Fields:</h4>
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

          <h4>Online Services:</h4>
          <p>For virtual/online services with no physical location:</p>
          <ul>
            <li>Set address to &quot;Online&quot; or &quot;Virtual&quot;</li>
            <li>Provide the country code</li>
            <li>Leave city, state, zip_code empty</li>
          </ul>
          <h4>Geocoding Provider:</h4>
          <p>
            <strong>Nominatim (OpenStreetMap)</strong> - Free, no API key needed
          </p>
          <p className="text-[0.85rem] italic">
            Rate limit: 1 request/second. Large uploads may take a few minutes.
          </p>

          <h4>Valid Milestones:</h4>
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
