import { useState, type DragEvent, type RefObject } from "react";
import { FileSpreadsheet, Upload } from "lucide-react";

import { cn } from "@/lib/utils";

export function Dropzone({
  file,
  uploading,
  inputRef,
  onPick,
}: {
  file: File | null;
  uploading: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onPick: (file: File) => void;
}) {
  const [dragActive, setDragActive] = useState(false);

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
    if (!uploading && e.dataTransfer.files?.[0]) onPick(e.dataTransfer.files[0]);
  };

  return (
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
        "mb-6 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:p-12",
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
        onChange={(e) => e.target.files?.[0] && onPick(e.target.files[0])}
        className="hidden"
      />

      {file ? (
        <div className="mx-auto flex w-fit max-w-full items-center gap-4 rounded-xl border border-border bg-card px-5 py-4 text-left">
          <FileSpreadsheet aria-hidden="true" className="size-8 text-primary" />
          <div className="min-w-0">
            <p className="text-sm font-semibold break-all text-foreground">{file.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{(file.size / 1024).toFixed(2)} KB</p>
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
  );
}
