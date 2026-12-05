import { useMemo, useState, type ReactNode } from "react";
import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BTN_LIP, SHEET } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;
export type Column<R extends Row = Row> = {
  key: string;
  label: string;
  render?: (value: R[string], row: R) => ReactNode;
};
export type Filter = { key: string; label: string; options: { value: string; label: string }[] };

const PER_PAGE = 20;
const ALL = "__all";

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

function exportCsv(columns: Column[], data: Row[], filename: string) {
  const cell = (v: unknown) => {
    if (v == null) return "";
    if (Array.isArray(v)) return v.join("; ");
    if (typeof v === "boolean") return v ? "Yes" : "No";
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [
    columns.map((c) => c.label).join(","),
    ...data.map((row) => columns.map((c) => cell(row[c.key])).join(",")),
  ].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}-${new Date().toISOString().split("T")[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ascending only, the table flips it for desc
function compare(a: unknown, b: unknown, key: string) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === "boolean") {
    a = a ? 1 : 0;
    b = b ? 1 : 0;
  }
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (/date|created_at|updated_at/.test(key)) {
    const da = +new Date(a as string);
    const db = +new Date(b as string);
    if (!isNaN(da) && !isNaN(db)) return da - db;
  }
  const sa = String(a).toLowerCase();
  const sb = String(b).toLowerCase();
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

export default function DataTable<R extends Row>({
  columns,
  data,
  onEdit,
  onDelete,
  loading,
  filters = [],
  exportFilename = "data",
}: {
  columns: Column<R>[];
  data: R[];
  onEdit?: (row: R) => void;
  onDelete?: (row: R) => void;
  loading?: boolean;
  filters?: Filter[];
  exportFilename?: string;
}) {
  const [active, setActive] = useState<Record<string, string>>({});

  // the dropdown filters narrow the data before the table sees it
  const filtered = useMemo(
    () =>
      data.filter((row) =>
        Object.entries(active).every(([k, v]) => {
          if (!v) return true;
          return v === "true" || v === "false" ? String(row[k]) === v : row[k] === v;
        }),
      ),
    [data, active],
  );

  const defs = useMemo(
    () =>
      columns.map((c) => ({
        id: c.key,
        header: c.label,
        accessorFn: (row: R) => row[c.key],
        sortFn: (
          a: { getValue: (id: string) => unknown },
          b: { getValue: (id: string) => unknown },
        ) => compare(a.getValue(c.key), b.getValue(c.key), c.key),
        meta: { render: c.render },
      })),
    [columns],
  );

  const table = useTable({
    features,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    columns: defs as any,
    data: filtered,
    initialState: { pagination: { pageIndex: 0, pageSize: PER_PAGE } },
    globalFilterFn: (row: { original: unknown }, _id: string, value: unknown) => {
      const q = String(value).toLowerCase();
      return columns.some((c) => {
        const v = (row.original as R)[c.key];
        return v && v.toString().toLowerCase().includes(q);
      });
    },
    getColumnCanGlobalFilter: () => true,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const t = table as any;
  const search: string = t.state.globalFilter ?? "";
  const pageIndex: number = t.state.pagination.pageIndex;
  const total: number = t.getPrePaginationRowModel().rows.length;
  const pages: number = t.getPageCount();
  const start = pageIndex * PER_PAGE;
  const actions = Boolean(onEdit || onDelete);

  if (loading) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        <Skeleton className="h-9 w-full max-w-[400px]" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
        <p role="status" className="sr-only">
          Loading data...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <Input
            type="search"
            aria-label="Search"
            placeholder="Search..."
            value={search}
            onChange={(e) => t.setGlobalFilter(e.target.value)}
            className="h-8 max-w-[320px] min-w-[200px] flex-1"
          />
          {filters.map((f) => (
            <div key={f.key} className="flex items-center gap-2">
              <Label
                htmlFor={`filter-${f.key}`}
                className="text-[0.9375rem] font-semibold whitespace-nowrap"
              >
                {f.label}:
              </Label>
              <Select
                value={active[f.key] || ALL}
                onValueChange={(v) => {
                  setActive((a) => ({ ...a, [f.key]: v === ALL ? "" : v }));
                  t.setPageIndex(0);
                }}
              >
                <SelectTrigger id={`filter-${f.key}`} size="sm" className="min-w-[150px]">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All</SelectItem>
                  {f.options.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span className="text-[0.9375rem] whitespace-nowrap text-(--muted-ink)">
            Showing {total === 0 ? 0 : start + 1}-{Math.min(start + PER_PAGE, total)} of {total}
          </span>
          <Button
            className={cn(BTN_LIP.outline, BTN_LIP.sm)}
            variant="outline"
            size="sm"
            title="Export filtered data to CSV"
            disabled={total === 0}
            onClick={() =>
              exportCsv(
                columns as Column[],
                t.getPrePaginationRowModel().rows.map((r: { original: Row }) => r.original),
                exportFilename,
              )
            }
          >
            Export CSV
          </Button>
        </div>
      </div>

      <div className={cn(SHEET, "overflow-hidden")}>
        <Table>
          <TableHeader>
            {t.getHeaderGroups().map((group: { id: string; headers: unknown[] }) => (
              <TableRow key={group.id}>
                {group.headers.map((h) => {
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  const header = h as any;
                  const dir = header.column.getIsSorted();
                  const Icon = dir === "asc" ? ArrowUp : dir === "desc" ? ArrowDown : ArrowUpDown;
                  return (
                    <TableHead
                      key={header.id}
                      aria-sort={
                        dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none"
                      }
                      className="h-10 px-3 py-2 align-middle text-[0.9375rem] text-(--muted-ink)"
                    >
                      <button
                        type="button"
                        title={`Sort by ${header.column.columnDef.header}`}
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex cursor-pointer items-center gap-1.5 font-bold hover:text-(--ink)"
                      >
                        {header.column.columnDef.header}
                        <Icon
                          className={dir ? "size-3.5 text-(--brand-ink)" : "size-3.5 opacity-40"}
                        />
                      </button>
                    </TableHead>
                  );
                })}
                {actions && (
                  <TableHead className="h-10 px-3 py-2 align-middle text-[0.9375rem] font-bold text-(--muted-ink)">
                    Actions
                  </TableHead>
                )}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {t.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (actions ? 1 : 0)}
                  className="h-32 text-center text-[0.9375rem] text-(--muted-ink)"
                >
                  No data found
                </TableCell>
              </TableRow>
            ) : (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              t.getRowModel().rows.map((row: any) => (
                <TableRow key={row.id}>
                  {columns.map((c) => {
                    const v = row.original[c.key];
                    return (
                      <TableCell
                        key={c.key}
                        className="px-3 py-2 align-middle text-[0.9375rem] whitespace-normal"
                      >
                        {c.render ? c.render(v, row.original) : v}
                      </TableCell>
                    );
                  })}
                  {actions && (
                    <TableCell className="px-3 py-2 align-middle">
                      <div className="flex items-center gap-2">
                        {onEdit && (
                          <Button
                            className={cn(
                              BTN_LIP.default,
                              BTN_LIP.sm,
                              cn(BTN_LIP.outline, BTN_LIP.sm),
                            )}
                            variant="outline"
                            size="sm"
                            onClick={() => onEdit(row.original)}
                          >
                            Edit
                          </Button>
                        )}
                        {onDelete && (
                          <Button
                            variant="outline"
                            size="sm"
                            className={cn(
                              BTN_LIP.outline,
                              BTN_LIP.sm,
                              cn(BTN_LIP.outline, BTN_LIP.sm, "text-destructive"),
                            )}
                            onClick={() => onDelete(row.original)}
                          >
                            Delete
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-4">
          <Button
            className={cn(BTN_LIP.outline, BTN_LIP.sm)}
            variant="outline"
            size="sm"
            disabled={!t.getCanPreviousPage()}
            onClick={() => t.previousPage()}
          >
            Previous
          </Button>
          <span className="text-[0.9375rem] text-(--muted-ink)">
            Page {pageIndex + 1} of {pages}
          </span>
          <Button
            className={cn(BTN_LIP.outline, BTN_LIP.sm)}
            variant="outline"
            size="sm"
            disabled={!t.getCanNextPage()}
            onClick={() => t.nextPage()}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
