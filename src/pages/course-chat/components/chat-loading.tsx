import { Skeleton } from "@/components/ui/skeleton";
import { ROOT } from "../constants";

export function ChatLoading() {
  return (
    <div className={ROOT}>
      <p role="status" className="sr-only">
        Loading chat...
      </p>
      <div aria-hidden="true" className="flex flex-col gap-4">
        <Skeleton className="h-8 w-full max-w-56" />
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    </div>
  );
}
