import { useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/admin/AdminUI";
import { useAuth } from "@/context/AuthContext";
import { MILESTONES } from "@/data/milestones";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/lib/styles";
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
  { key: "successful", label: "Successful", icon: "✅", tone: "bg-[#f0fdf4] border-[#86efac]" },
  { key: "failed", label: "Failed", icon: "❌", tone: "bg-[#fef2f2] border-[#fca5a5]" },
  { key: "skipped", label: "Skipped", icon: "⏭️", tone: "bg-[#fef9c3] border-[#fde047]" },
  { key: "total", label: "Total", icon: "📊", tone: "bg-[#eff6ff] border-[#93c5fd]" },
] as const;

const CARD = "rounded-xl bg-white p-8 max-sm:p-6 dark:bg-[#1f2937]";
const CELL = "border-b border-[#e5e7eb] p-3 text-left text-[0.9rem]";
// the page-level red error box leaked onto the error cell, so it floats bottom right
const ERROR_CELL =
  "fixed right-8 bottom-8 z-[1000] mt-1.5 mb-8 flex max-w-[400px] items-center justify-between gap-3 rounded-lg border-2 border-[#ef4444] border-b border-b-[#e5e7eb] bg-[#fee2e2] p-3 text-left text-[0.9rem] leading-[1.5] text-[#1a1a1a] shadow-[0_4px_12px_rgba(0,0,0,0.15)] max-md:right-4 max-md:bottom-4 max-md:left-4 max-md:max-w-none";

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
    <div className="mx-auto max-w-[1400px] p-8 max-sm:p-4">
      <PageHeader
        title="Care Resources Management"
        subtitle="Upload and manage care roadmap resources"
        leaked
      />

      <div className="grid grid-cols-[2fr_1fr] gap-8 max-lg:grid-cols-1">
        <div className={cn(CARD, "shadow-[0_2px_8px_rgba(0,0,0,0.1)]")}>
          <h2 className="m-0 mb-6 text-[1.5rem] font-bold text-[light-dark(#1a1a1a,#f9fafb)]">
            Bulk Upload Resources
          </h2>

          <div className="mb-8 rounded-lg bg-[#f8f9fa] p-6 dark:bg-[#111827]">
            <h3 className="m-0 mb-4 text-[1.1rem] font-bold text-[light-dark(#1a1a1a,#f9fafb)]">
              📋 Instructions
            </h3>
            <ol className="mt-4 mr-0 mb-6 ml-6 p-0 text-[#666] [&>li]:mb-2">
              <li>Download the CSV template below</li>
              <li>Fill in resource details (coordinates will be auto-generated from addresses)</li>
              <li>Upload the completed file</li>
              <li>Review results and fix any errors</li>
            </ol>
            <button
              type="button"
              className={BTN_SECONDARY}
              onClick={() =>
                download("/templates/care-resources-template.csv", "care-resources-template.csv")
              }
            >
              📥 Download CSV Template
            </button>
          </div>

          <div
            onDragEnter={onDrag}
            onDragLeave={onDrag}
            onDragOver={onDrag}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={cn(
              "mb-6 cursor-pointer rounded-xl border-2 border-dashed p-12 text-center transition-all duration-300 max-sm:px-4 max-sm:py-8",
              file
                ? "border-[#10b981] bg-[#f0fdf4]"
                : dragActive
                  ? "scale-[1.02] border-[#7c3aed] bg-[#f2efff]"
                  : "border-[#d1d5db] bg-[#fafafa] hover:border-[#7c3aed] hover:bg-[#f9f5ff] dark:bg-[#111827]",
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
              <div className="flex items-center gap-4 rounded-lg border border-[#e5e7eb] bg-white px-5 py-4 dark:bg-[#1f2937]">
                <span className="text-[2.5rem]">📄</span>
                <div>
                  <p className="m-0 text-[0.95rem] font-semibold text-[light-dark(#1a1a1a,#f9fafb)]">
                    {file.name}
                  </p>
                  <p className="m-0 mt-1 text-[0.9rem] text-[#666]">
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 [&>p]:m-0 [&>p]:text-[#666]">
                <span className="mb-2 text-[3rem]">📤</span>
                <p>Drag & drop your CSV or Excel file here</p>
                <p className="text-[0.9rem]">or click to browse</p>
                <p className="text-[0.85rem]">Supports: .csv, .xlsx, .xls</p>
              </div>
            )}
          </div>

          {file && !uploading && (
            <div className="flex justify-center gap-4 max-sm:flex-col">
              <button type="button" className={BTN_PRIMARY} onClick={upload}>
                🚀 Upload Resources
              </button>
              <button type="button" className={BTN_SECONDARY} onClick={clearFile}>
                ✕ Clear
              </button>
            </div>
          )}

          {uploading && (
            <div className="mt-6 rounded-lg bg-[#f8f9fa] p-6 dark:bg-[#111827]">
              <div className="mb-3 flex items-center justify-between font-semibold text-[light-dark(#1a1a1a,#f9fafb)]">
                <span>Uploading resources...</span>
                <span>
                  {progress.current} / {progress.total}
                </span>
              </div>
              <div className="mb-3 h-2 overflow-hidden rounded-sm bg-[#e5e7eb]">
                <div
                  className="h-full rounded-sm bg-linear-90 from-[#7c3aed] to-[#a78bfa] transition-[width] duration-300"
                  style={{
                    width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%`,
                  }}
                />
              </div>
              <p className="m-0 text-center text-[0.85rem] text-[#666]">
                ⏱️ This may take 1-2 seconds per resource for geocoding
              </p>
            </div>
          )}

          {results && (
            <div className="mt-8 border-t-2 border-[#e5e7eb] pt-8">
              <h3 className="m-0 mb-6 text-[1.3rem] font-bold text-[light-dark(#1a1a1a,#f9fafb)]">
                Upload Results
              </h3>

              <div className="mb-8 grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1">
                {STATS.map((s) => (
                  <div
                    key={s.key}
                    className={cn("flex items-center gap-4 rounded-lg border p-6", s.tone)}
                  >
                    {/* icon box and lowercase label came from the dashboard stat cards */}
                    <span className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-[rgba(79,70,229,0.1)] text-[2rem] leading-[1.6] max-md:size-12">
                      {s.icon}
                    </span>
                    <div>
                      <p className="m-0 text-[1.8rem] font-bold text-[#1a1a1a] max-md:text-[2rem]">
                        {results[s.key]}
                      </p>
                      <p className="m-0 mt-1 text-[0.9rem] font-medium tracking-[0.5px] text-[#5C7A99] lowercase max-md:text-[12px]">
                        {s.label}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {results.errors.length > 0 && (
                <div className="mt-8 rounded-lg border border-[#fca5a5] bg-[#fef2f2] p-6">
                  <div className="mb-4 flex items-center justify-between max-sm:flex-col max-sm:items-start max-sm:gap-4">
                    <h4 className="m-0 font-bold text-[#991b1b]">
                      ⚠️ Errors ({results.errors.length})
                    </h4>
                    <button
                      type="button"
                      className={cn(
                        BTN_SECONDARY,
                        "px-4 py-2 text-[0.9rem] max-md:py-3 max-md:text-[14px]",
                      )}
                      onClick={downloadErrors}
                    >
                      📥 Download Error Report
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse overflow-hidden rounded-lg bg-white">
                      <thead>
                        <tr>
                          {["Row", "Name", "Address", "Error"].map((h) => (
                            <th
                              key={h}
                              className={cn(CELL, "bg-[#f9fafb] font-semibold text-[#374151]")}
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {results.errors.slice(0, 10).map((e, i) => (
                          <tr key={i}>
                            <td className={cn(CELL, "text-[#1a1a1a]")}>{e.row}</td>
                            <td className={cn(CELL, "text-[#1a1a1a]")}>{e.name}</td>
                            <td className={cn(CELL, "text-[#1a1a1a]")}>{e.address}</td>
                            <td className={ERROR_CELL}>{e.error}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {results.errors.length > 10 && (
                      <p className="m-0 mt-4 text-center text-[0.85rem] text-[#666]">
                        Showing first 10 errors. Download full report for all{" "}
                        {results.errors.length} errors.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {results.successful > 0 && (
                <div className="my-6 flex items-center justify-center gap-3 rounded-lg border border-[#86efac] bg-[#f0fdf4] p-4 text-center text-[1.1rem] font-semibold text-[#166534]">
                  🎉 Successfully uploaded {results.successful} resource
                  {results.successful !== 1 ? "s" : ""}!
                </div>
              )}
            </div>
          )}
        </div>

        <div
          className={cn(
            CARD,
            "sticky top-8 h-fit border border-[#e5e7eb] shadow-[0_4px_12px_rgba(0,0,0,0.08)] max-lg:static dark:border-[#374151]",
            "[&_h4]:mx-0 [&_h4]:mt-6 [&_h4]:mb-2 [&_h4]:text-[1rem] [&_h4]:font-bold [&_h4]:text-[light-dark(#374151,#e5e7eb)]",
            "[&_li]:mb-1 [&_p]:my-2 [&_p]:leading-[1.6] [&_p]:text-[#666] [&_ul]:mt-2 [&_ul]:mr-0 [&_ul]:mb-0 [&_ul]:ml-6 [&_ul]:p-0 [&_ul]:text-[#666]",
          )}
        >
          <h3 className="m-0 mb-4 text-[1.2rem] font-bold text-[light-dark(#1a1a1a,#f9fafb)]">
            ℹ️ About Geocoding
          </h3>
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

          <h4> Online Services:</h4>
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
