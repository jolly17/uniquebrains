import { Skeleton } from "@/components/ui/skeleton";

export function CourseDetailSkeleton() {
  return (
    <div className="mx-auto max-w-page px-6 py-12 md:px-12">
      <p role="status" className="sr-only">
        Loading course...
      </p>
      <div aria-hidden className="grid gap-12 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-5">
          <Skeleton className="h-9 w-32 rounded-full" />
          <Skeleton className="h-16 w-3/4" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-72 rounded-3xl" />
      </div>
    </div>
  );
}
