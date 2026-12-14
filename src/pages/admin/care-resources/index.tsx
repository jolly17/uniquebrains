import { useRef, useState } from "react";
import { toast } from "sonner";
import { Download, FileSpreadsheet, Upload } from "lucide-react";

import { useBulkUpload } from "@/apis/admin";
import { PageHeader } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/context/AuthContext";

import { Dropzone } from "./components/dropzone";
import { GeocodingHelp } from "./components/geocoding-help";
import { UploadResults } from "./components/upload-results";
import { CARD } from "./constants";
import { download } from "./utils";

export default function AdminCareResources() {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const bulk = useBulkUpload();
  const uploading = bulk.isPending;
  const results = bulk.data;
  const [progress, setProgress] = useState({ current: 0, total: 0 });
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
    bulk.reset();
  };

  const upload = () => {
    if (!file) return toast.warning("Please select a file first");
    setProgress({ current: 0, total: 0 });
    bulk.mutate(
      { file, user: user!, onProgress: (current, total) => setProgress({ current, total }) },
      { onSuccess: clearFile },
    );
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
            <ol className="mt-4 mr-0 mb-6 ml-6 list-decimal p-0 text-muted-foreground [&>li]:mb-2">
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

          <Dropzone file={file} uploading={uploading} inputRef={inputRef} onPick={pick} />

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

          {results && <UploadResults results={results} />}
        </div>

        <GeocodingHelp />
      </div>
    </div>
  );
}
