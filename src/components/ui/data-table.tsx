import { useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type RowData,
  type SortingState,
  type Table as TableInstance,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Search } from "lucide-react";

import { ADMIN_CARD } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    headClass?: string;
    cellClass?: string | ((row: TData) => string);
  }
}

export type Filter = { key: string; label: string; options: { value: string; label: string }[] };

const PER_PAGE = 20;
const ALL = "__all__";

function exportCsv<T>(table: TableInstance<T>, filename: string) {
  const columns = table.getAllLeafColumns().filter((c) => c.accessorFn);
  const cell = (v: unknown) => {
    if (v == null) return "";
    if (Array.isArray(v)) return v.join("; ");
    if (typeof v === "boolean") return v ? "Yes" : "No";
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [
    columns.map((c) => c.columnDef.header as string).join(","),
    ...table
      .getPrePaginationRowModel()
      .rows.map((row) => columns.map((c) => cell(row.getValue(c.id))).join(",")),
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

// empty values stay at the bottom whichever way you sort
function compare(a: unknown, b: unknown, key: string, dir: 1 | -1) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === "boolean") {
    a = a ? 1 : 0;
    b = b ? 1 : 0;
  }
  if (typeof a === "number" && typeof b === "number") return (a - b) * dir;
  if (/date|created_at|updated_at/.test(key)) {
    const da = +new Date(a as string);
    const db = +new Date(b as string);
    if (!isNaN(da) && !isNaN(db)) return (da - db) * dir;
  }
  const sa = String(a).toLowerCase();
  const sb = String(b).toLowerCase();
  return sa < sb ? -dir : sa > sb ? dir : 0;
}

function TableGrid<T>({
  table,
  headerClassName,
  rowClassName,
}: {
  table: TableInstance<T>;
  headerClassName?: string;
  rowClassName?: string;
}) {
  const rows = table.getRowModel().rows;

  return (
    <Table>
      <TableHeader className={headerClassName}>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id}>
            {group.headers.map((header) => {
              const { column } = header;
              const label = flexRender(column.columnDef.header, header.getContext());
              if (!column.getCanSort()) {
                return (
                  <TableHead key={header.id} className={column.columnDef.meta?.headClass}>
                    {label}
                  </TableHead>
                );
              }
              const sorted = column.getIsSorted();
              const Icon = !sorted ? ArrowUpDown : sorted === "asc" ? ArrowUp : ArrowDown;
              return (
                <TableHead
                  key={header.id}
                  aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : "none"}
                  className="h-auto p-0"
                >
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 w-full justify-between rounded-none px-4 font-semibold"
                    onClick={column.getToggleSortingHandler()}
                  >
                    {label}
                    <Icon aria-hidden="true" className="size-3.5" />
                  </Button>
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell
              colSpan={table.getAllLeafColumns().length}
              className="h-48 text-center text-muted-foreground"
            >
              No data found
            </TableCell>
          </TableRow>
        ) : (
          rows.map((row) => (
            <TableRow key={row.id} className={rowClassName}>
              {row.getVisibleCells().map((cell) => {
                const cls = cell.column.columnDef.meta?.cellClass;
                return (
                  <TableCell
                    key={cell.id}
                    className={typeof cls === "function" ? cls(row.original) : cls}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                );
              })}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

// just rows and headers, no toolbar or sorting
export function SimpleTable<T>({
  columns,
  data,
  rowClassName,
}: {
  columns: ColumnDef<T>[];
  data: T[];
  rowClassName?: string;
}) {
  // fine here, we do not use the react compiler
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    columns,
    data,
    getCoreRowModel: getCoreRowModel(),
    enableSorting: false,
  });

  return <TableGrid table={table} rowClassName={rowClassName} />;
}

// one table for every admin list: search, filters, sort, paging, csv. scrolls sideways on phones
export function DataTable<T extends object>({
  columns,
  data,
  onEdit,
  onDelete,
  loading,
  filters = [],
  exportFilename = "data",
}: {
  columns: ColumnDef<T>[];
  data: T[];
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  loading?: boolean;
  filters?: Filter[];
  exportFilename?: string;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([]);

  const actions: ColumnDef<T> = {
    id: "actions",
    header: "Actions",
    meta: { headClass: "h-11 px-4 font-semibold", cellClass: "px-4 py-3" },
    cell: ({ row }) => (
      <div className="flex gap-2">
        {onEdit && (
          <Button type="button" onClick={() => onEdit(row.original)} variant="outline" size="sm">
            Edit
          </Button>
        )}
        {onDelete && (
          <Button
            type="button"
            onClick={() => onDelete(row.original)}
            variant="destructive"
            size="sm"
          >
            Delete
          </Button>
        )}
      </div>
    ),
  };

  // eslint-disable-next-line react-hooks/incompatible-library
  const table: TableInstance<T> = useReactTable({
    data,
    columns: onEdit || onDelete ? [...columns, actions] : columns,
    defaultColumn: {
      meta: { cellClass: "px-4 py-3 whitespace-normal" },
      // tanstack flips the result for desc, so undo that to keep empties last
      sortingFn: (a, b, id) => {
        const dir = table.getState().sorting[0]?.desc ? -1 : 1;
        const x = (a.original as Record<string, unknown>)[id];
        const y = (b.original as Record<string, unknown>)[id];
        return compare(x, y, id, dir) * dir;
      },
      sortUndefined: false,
      filterFn: (row, id, v: string) =>
        v === "true" || v === "false" ? String(row.getValue(id)) === v : row.getValue(id) === v,
    },
    getRowId: (row, i) => String((row as { id?: string }).id || i),
    state: {
      sorting,
      columnFilters,
      globalFilter: search,
      pagination: { pageIndex: page, pageSize: PER_PAGE },
    },
    onSortingChange: (updater) => {
      setSorting(updater);
      setPage(0);
    },
    onColumnFiltersChange: setColumnFilters,
    sortDescFirst: false,
    enableMultiSort: false,
    globalFilterFn: (row, id, q: string) => {
      const v = row.getValue(id);
      return Boolean(v) && String(v).toLowerCase().includes(q.toLowerCase());
    },
    getColumnCanGlobalFilter: () => true,
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  if (loading) {
    return (
      <div className={cn(ADMIN_CARD, "p-4 sm:p-6")}>
        <p role="status" className="sr-only">
          Loading data...
        </p>
        <div aria-hidden="true" className="flex flex-col gap-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const total = table.getPrePaginationRowModel().rows.length;
  const pages = table.getPageCount();
  // rows got deleted from under the last page
  if (page > 0 && page >= pages) setPage(Math.max(0, pages - 1));
  const start = page * PER_PAGE;

  return (
    <div className={cn(ADMIN_CARD, "overflow-hidden")}>
      <div className="flex flex-col gap-4 border-b border-border p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:max-w-sm sm:flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label="Search table"
              placeholder="Search..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full pl-9"
            />
          </div>
          {filters.map((f) => (
            <Select
              key={f.key}
              value={(table.getColumn(f.key)?.getFilterValue() as string) || ALL}
              onValueChange={(v) => {
                table.getColumn(f.key)?.setFilterValue(v === ALL ? "" : v);
                setPage(0);
              }}
            >
              <SelectTrigger aria-label={f.label} className="w-full sm:w-44">
                <SelectValue placeholder={f.label} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Any {f.label.toLowerCase()}</SelectItem>
                {f.options.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Showing {total === 0 ? 0 : start + 1}-{Math.min(start + PER_PAGE, total)} of {total}
          </p>
          <Button
            type="button"
            title="Export filtered data to CSV"
            disabled={total === 0}
            onClick={() => exportCsv(table, exportFilename)}
            variant="outline"
            size="sm"
          >
            <Download aria-hidden="true" />
            Export CSV
          </Button>
        </div>
      </div>

      <TableGrid table={table} headerClassName="bg-muted" />

      {pages > 1 && (
        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page + 1} of {pages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page === pages - 1}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
