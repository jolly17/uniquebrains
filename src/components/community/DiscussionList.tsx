import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CHIP_PILL } from "@/lib/styles";
import { cn } from "@/lib/utils";

import { authorName, isNew, timeAgo } from "./format";
import { PAGE_SIZE, SORTS, useListParams } from "./useListParams";

export type QuestionRow = {
  id: string;
  title: string;
  created_at: string;
  is_anonymous: boolean;
  answer_count: number;
  profiles?: { first_name?: string; last_name?: string } | null;
  topics?: { name: string; slug: string } | null;
};

function Highlight({ text, term }: { text: string; term: string }) {
  if (!term.trim()) return text;
  const safe = term.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.split(new RegExp(`(${safe})`, "gi")).map((part, i) =>
    part.toLowerCase() === term.trim().toLowerCase() ? (
      <mark key={i} className="rounded-sm bg-community px-0.5 text-foreground">
        {part}
      </mark>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

// dense thread rows with the sort toggle on top and pagination below
export function DiscussionList({
  heading,
  rows,
  total,
  loading,
  empty,
  headingAction,
  showTopic = false,
}: {
  heading: ReactNode;
  rows: QuestionRow[];
  total: number;
  loading: boolean;
  empty: ReactNode;
  headingAction?: ReactNode;
  showTopic?: boolean;
}) {
  const { sort, page, search, setSort, setPage, pageHref } = useListParams();
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const first = (page - 1) * PAGE_SIZE + 1;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold">{heading}</h2>
          {headingAction}
        </div>
        <ToggleGroup
          type="single"
          value={sort}
          onValueChange={setSort}
          spacing={2}
          aria-label="Sort discussions"
          className="flex-wrap"
        >
          {SORTS.map((s) => (
            <ToggleGroupItem key={s.value} value={s.value} className={cn(CHIP_PILL, "text-base")}>
              {s.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <ul className="mt-5 list-none divide-y divide-border border-y border-border">
        {loading && !rows.length
          ? Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="py-4">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="mt-2 h-5 w-1/3" />
              </li>
            ))
          : rows.map((q) => (
              <li key={q.id}>
                <Link
                  to={`/community/${q.topics?.slug}/question/${q.id}`}
                  className="flex flex-col gap-2 px-1 py-4 hover:bg-muted sm:flex-row sm:items-start sm:justify-between sm:gap-6"
                >
                  <span className="min-w-0">
                    <span className="block text-lg leading-snug font-bold">
                      <Highlight text={q.title} term={search} />
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 text-base text-muted-foreground">
                      {showTopic && <span className="font-bold">{q.topics?.name}</span>}
                      <span>{authorName(q.is_anonymous, q.profiles)}</span>
                      {isNew(q.created_at) && (
                        <Badge className="bg-community text-foreground">New</Badge>
                      )}
                    </span>
                  </span>
                  <span className="shrink-0 text-base text-muted-foreground sm:text-right">
                    <strong className="text-lg text-foreground sm:block">
                      {q.answer_count} {q.answer_count === 1 ? "reply" : "replies"}
                    </strong>{" "}
                    {timeAgo(q.created_at)}
                  </span>
                </Link>
              </li>
            ))}
        {!loading && rows.length === 0 && <li className="py-12 text-center">{empty}</li>}
      </ul>

      {total > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <span className="text-base text-muted-foreground">
            Showing {first} to {Math.min(page * PAGE_SIZE, total)} of {total}
          </span>
          <Pagination className="mx-0 w-auto">
            <PaginationContent className="list-none">
              <PaginationItem>
                <PaginationPrevious
                  href={pageHref(page - 1)}
                  aria-disabled={page <= 1}
                  className={cn(page <= 1 && "pointer-events-none opacity-50")}
                  onClick={(e) => (e.preventDefault(), setPage(page - 1))}
                />
              </PaginationItem>
              {pageItems(page, pages).map((p, i) => (
                <PaginationItem key={i}>
                  {p === null ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      href={pageHref(p)}
                      isActive={p === page}
                      onClick={(e) => (e.preventDefault(), setPage(p))}
                    >
                      {p}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  href={pageHref(page + 1)}
                  aria-disabled={page >= pages}
                  className={cn(page >= pages && "pointer-events-none opacity-50")}
                  onClick={(e) => (e.preventDefault(), setPage(page + 1))}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}

// 1 ... 4 5 6 ... 9, null is a gap
function pageItems(page: number, pages: number): (number | null)[] {
  const keep = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const out: (number | null)[] = [];
  [...keep]
    .sort((a, b) => a - b)
    .forEach((p, i, all) => {
      if (i && p - all[i - 1] > 1) out.push(null);
      out.push(p);
    });
  return out;
}
