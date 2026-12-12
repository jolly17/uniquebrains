import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";

export function Pager({
  page,
  pages,
  pageHref,
  onPageChange,
}: {
  page: number;
  pages: number;
  pageHref: (page: number) => string;
  onPageChange: (page: number) => void;
}) {
  return (
    <Pagination className="mx-0 w-auto">
      <PaginationContent className="list-none flex-wrap p-0">
        <PaginationItem>
          <PaginationPrevious
            href={pageHref(page - 1)}
            aria-disabled={page <= 1}
            className={cn(page <= 1 && "pointer-events-none opacity-50")}
            onClick={(e) => (e.preventDefault(), onPageChange(page - 1))}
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
                onClick={(e) => (e.preventDefault(), onPageChange(p))}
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
            onClick={(e) => (e.preventDefault(), onPageChange(page + 1))}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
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
