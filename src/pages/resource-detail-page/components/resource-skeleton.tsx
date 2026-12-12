import { Skeleton } from "@/components/ui/skeleton";
import { CARD } from "@/lib/styles";
import { cn } from "@/lib/utils";

import { PAGE } from "../constants";

export function ResourceSkeleton() {
  return (
    <div className={PAGE}>
      <p role="status" className="sr-only">
        Loading resource...
      </p>
      <div aria-hidden="true" className={cn(CARD, "mx-auto max-w-4xl space-y-4 p-6 md:p-10")}>
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-11 w-2/3" />
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="mt-8 h-7 w-56" />
        <Skeleton className="h-36 w-full rounded-xl" />
      </div>
    </div>
  );
}
