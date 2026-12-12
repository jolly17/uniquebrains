import { Mail } from "lucide-react";

import { ADMIN_CARD } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function EmailByCourse({
  courses,
  count,
  onPick,
}: {
  courses: string[];
  count: (title: string) => number;
  onPick: (title: string) => void;
}) {
  return (
    <div className={cn(ADMIN_CARD, "mb-6 p-4 sm:p-6")}>
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
        <Mail aria-hidden="true" className="size-5" />
        Email students by course
      </h2>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {courses.map((title) => {
          const n = count(title);
          return (
            <Button
              key={title}
              type="button"
              onClick={() => onPick(title)}
              variant="outline"
              className="h-auto min-w-44 flex-col items-start py-3 text-left whitespace-normal max-sm:w-full"
            >
              <span className="font-semibold break-words">{title}</span>
              <span className="text-xs text-muted-foreground">
                {n} student{n !== 1 ? "s" : ""}
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
