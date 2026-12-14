import ErrorState from "@/components/ErrorState";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

export function HomeworkSkeleton() {
  return (
    <div>
      <p role="status" className="sr-only">
        Loading homework...
      </p>
      <div aria-hidden="true" className="flex flex-col gap-4">
        <Skeleton className="h-28 w-full rounded-3xl" />
        <Skeleton className="h-28 w-full rounded-3xl" />
      </div>
    </div>
  );
}

export function HomeworkError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert">
      <ErrorState message="We couldn't load the homework" onRetry={onRetry} />
    </div>
  );
}

export function HomeworkEmpty({ title, text }: { title: string; text: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{text}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
