import { type buildTree, type ReplySort } from "@/components/community/replies";
import { ReplyTree } from "@/components/community/ReplyTree";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CHIP_PILL } from "@/lib/styles";
import { cn } from "@/lib/utils";

import { SORTS } from "../constants";

export function RepliesSection({
  count,
  sort,
  onSort,
  loading,
  tree,
  questionId,
  askerId,
  canNest,
  requireLogin,
}: {
  count: number;
  sort: ReplySort;
  onSort: (sort: string) => void;
  loading: boolean;
  tree: ReturnType<typeof buildTree>;
  questionId: string;
  askerId: string;
  canNest: boolean;
  requireLogin: () => void;
}) {
  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">
          {count} {count === 1 ? "reply" : "replies"}
        </h2>
        <ToggleGroup
          type="single"
          value={sort}
          onValueChange={(v) => v && onSort(v)}
          spacing={2}
          aria-label="Sort replies"
        >
          {SORTS.map((s) => (
            <ToggleGroupItem key={s.value} value={s.value} className={cn(CHIP_PILL, "text-base")}>
              {s.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      {canNest && tree.length > 0 && (
        <p className="mt-2 text-base text-muted-foreground">Select a line to collapse a branch</p>
      )}

      <div className="mt-6">
        {loading ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <ReplyTree
            nodes={tree}
            questionId={questionId}
            askerId={askerId}
            canNest={canNest}
            requireLogin={requireLogin}
          />
        )}
      </div>
    </section>
  );
}
