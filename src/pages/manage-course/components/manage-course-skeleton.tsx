import { PageContainer } from "@/components/page";
import { Skeleton } from "@/components/ui/skeleton";

export function ManageCourseSkeleton() {
  return (
    <PageContainer>
      <p role="status" className="sr-only">
        Loading course...
      </p>
      <div aria-hidden="true">
        <div className="mb-8 flex flex-col gap-3">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-5 w-72" />
        </div>
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <div className="mb-8 flex gap-2 overflow-hidden">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-11 w-28" />
          ))}
        </div>
        <div className="flex min-h-[400px] flex-col gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    </PageContainer>
  );
}
