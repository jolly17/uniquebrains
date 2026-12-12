import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

import { PAGE } from "../constants";

export function ResourceSkeleton() {
  return (
    <div className={PAGE}>
      <p role="status" className="sr-only">
        Loading resource...
      </p>
      <Card variant="panel" aria-hidden="true" className="mx-auto max-w-4xl space-y-4 p-6 md:p-10">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-11 w-2/3" />
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="mt-8 h-7 w-56" />
        <Skeleton className="h-36 w-full rounded-xl" />
      </Card>
    </div>
  );
}
