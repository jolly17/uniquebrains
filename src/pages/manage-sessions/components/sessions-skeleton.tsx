import { PageContainer } from "@/components/page";
import { Skeleton } from "@/components/ui/skeleton";
import { CARD } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function SessionsSkeleton() {
  return (
    <PageContainer>
      <p role="status" className="sr-only">
        Loading sessions...
      </p>
      <div aria-hidden="true" className={cn(CARD, "p-4 sm:p-6")}>
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-10 w-full sm:w-52" />
        </div>
        <div className="flex flex-col gap-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={cn(CARD, "flex flex-col gap-4 p-4 shadow-none md:flex-row md:gap-6")}
            >
              <Skeleton className="h-24 w-full md:w-32" />
              <div className="flex flex-1 flex-col justify-center gap-2">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageContainer>
  );
}
