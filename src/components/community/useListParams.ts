import { useSearchParams } from "react-router-dom";

import type { QuestionSort } from "@/services/communityService";

export const PAGE_SIZE = 12;

export const SORTS: { value: QuestionSort; label: string }[] = [
  { value: "recent", label: "Newest" },
  { value: "popular", label: "Popular" },
  { value: "replies", label: "Most replies" },
  { value: "unanswered", label: "Unanswered" },
];

// sort and page live in the url so a filtered list can be shared
export function useListParams() {
  const [params, setParams] = useSearchParams();
  const sort = (SORTS.find((s) => s.value === params.get("sort"))?.value ??
    "recent") as QuestionSort;
  const page = Math.max(1, Number(params.get("page")) || 1);
  const search = params.get("q") ?? "";

  const set = (changes: Record<string, string | null>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(changes))
          if (v) next.set(k, v);
          else next.delete(k);
        return next;
      },
      { replace: true },
    );

  return {
    sort,
    page,
    search,
    setSort: (s: string) => s && set({ sort: s === "recent" ? null : s, page: null }),
    setPage: (p: number) => set({ page: p > 1 ? String(p) : null }),
    setSearch: (q: string) => set({ q: q || null, page: null }),
    pageHref: (p: number) => {
      const next = new URLSearchParams(params);
      if (p > 1) next.set("page", String(p));
      else next.delete("page");
      return `?${next}`;
    },
  };
}
