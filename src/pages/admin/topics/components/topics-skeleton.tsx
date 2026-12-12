import { ADMIN_CARD } from "@/components/admin/AdminUI";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function TopicsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-page">
      <p role="status" className="sr-only">
        Loading topics...
      </p>
      <div aria-hidden="true" className="flex flex-col gap-6">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={cn(
              ADMIN_CARD,
              "flex flex-col items-start gap-4 p-4 sm:p-6 md:flex-row md:gap-6",
            )}
          >
            <Skeleton className="h-36 w-full shrink-0 rounded-lg md:h-24 md:w-48" />
            <div className="flex flex-1 flex-col gap-3">
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/4" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-9 w-24" />
              <Skeleton className="h-9 w-24" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
