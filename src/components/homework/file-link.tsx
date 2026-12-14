import { Paperclip } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { fileName, openCourseFile } from "@/services/courseFileService";

export function FileLink({ path, label }: { path: string; label?: string }) {
  const name = fileName(path);
  return (
    <Button
      type="button"
      variant="text"
      className="max-w-full justify-start text-left whitespace-normal"
      onClick={() => openCourseFile(path).catch((e: Error) => toast.error(e.message))}
    >
      <Paperclip aria-hidden="true" />
      <span className="min-w-0 break-all">{label ?? name}</span>
      <span className="sr-only">(opens in a new tab)</span>
    </Button>
  );
}
