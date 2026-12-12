import type { ColumnDef } from "@tanstack/react-table";

import { cn } from "@/lib/utils";

import { LABEL, VALUE } from "./constants";

export type DiffRow = { label: string; now: string; next: string };

export const diffColumns: ColumnDef<DiffRow>[] = [
  {
    accessorKey: "label",
    header: "",
    meta: { headClass: "w-36", cellClass: cn(LABEL, "whitespace-normal") },
  },
  {
    accessorKey: "now",
    header: "Live now",
    meta: { headClass: LABEL, cellClass: cn(VALUE, "min-w-48 whitespace-pre-line") },
  },
  {
    accessorKey: "next",
    header: "New scrape",
    meta: {
      headClass: LABEL,
      cellClass: ({ now, next }) =>
        cn(VALUE, "min-w-48 whitespace-pre-line", now !== next && "bg-secondary font-medium"),
    },
  },
];
