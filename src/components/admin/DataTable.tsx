import { useMemo, useState, type ReactNode } from "react";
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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;
export type Column<R extends Row = Row> = {
  key: string;
  label: string;
  render?: (value: R[string], row: R) => ReactNode;
};
export type Filter = { key: string; label: string; options: { value: string; label: string }[] };

const PER_PAGE = 20;
const ALL = "__all__";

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

// one table for every admin list: search, filters, sort, paging, csv. scrolls sideways on phones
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
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string | null; dir: 1 | -1 }>({ key: null, dir: 1 });

  const rows = useMemo(() => {
    const q = search.toLowerCase();
    const out = data.filter((row) => {
      if (q && !columns.some((c) => row[c.key] && row[c.key].toString().toLowerCase().includes(q)))
        return false;
      return Object.entries(active).every(([k, v]) => {
        if (!v) return true;
        return v === "true" || v === "false" ? String(row[k]) === v : row[k] === v;
      });
    });
    const { key, dir } = sort;
    return key ? [...out].sort((a, b) => compare(a[key], b[key], key, dir)) : out;
  }, [data, search, active, sort, columns]);

  const pages = Math.ceil(rows.length / PER_PAGE);
  const currentPage = Math.min(page, Math.max(1, pages));
  const start = (currentPage - 1) * PER_PAGE;
  const shown = rows.slice(start, start + PER_PAGE);
  const actions = Boolean(onEdit || onDelete);

  // asc, then desc, then off
  const toggleSort = (key: string) => {
    setSort((s) =>
      s.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : { key: null, dir: 1 },
    );
    setPage(1);
  };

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
                setPage(1);
              }}
              className="w-full pl-9"
            />
          </div>
          {filters.map((f) => (
            <Select
              key={f.key}
              value={active[f.key] || ALL}
              onValueChange={(v) => {
                setActive((a) => ({ ...a, [f.key]: v === ALL ? "" : v }));
                setPage(1);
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
            Showing {rows.length === 0 ? 0 : start + 1}-{Math.min(start + PER_PAGE, rows.length)} of{" "}
            {rows.length}
          </p>
          <Button
            type="button"
            title="Export filtered data to CSV"
            disabled={rows.length === 0}
            onClick={() => exportCsv(columns as Column[], rows, exportFilename)}
            variant="outline"
            size="sm"
          >
            <Download aria-hidden="true" />
            Export CSV
          </Button>
        </div>
      </div>

      <Table>
        <TableHeader className="bg-muted">
          <TableRow>
            {columns.map((c) => {
              const on = sort.key === c.key;
              const Icon = !on ? ArrowUpDown : sort.dir === 1 ? ArrowUp : ArrowDown;
              return (
                <TableHead
                  key={c.key}
                  aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
                  className="h-auto p-0"
                >
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 w-full justify-between rounded-none px-4 font-semibold"
                    onClick={() => toggleSort(c.key)}
                  >
                    {c.label}
                    <Icon aria-hidden="true" className="size-3.5" />
                  </Button>
                </TableHead>
              );
            })}
            {actions && <TableHead className="h-11 px-4 font-semibold">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={columns.length + (actions ? 1 : 0)}
                className="h-48 text-center text-muted-foreground"
              >
                No data found
              </TableCell>
            </TableRow>
          ) : (
            shown.map((row, i) => (
              <TableRow key={row.id || i}>
                {columns.map((c) => (
                  <TableCell key={c.key} className="px-4 py-3 whitespace-normal">
                    {c.render ? c.render(row[c.key], row) : row[c.key]}
                  </TableCell>
                ))}
                {actions && (
                  <TableCell className="px-4 py-3">
                    <div className="flex gap-2">
                      {onEdit && (
                        <Button type="button" onClick={() => onEdit(row)} variant="outline" size="sm">
                          Edit
                        </Button>
                      )}
                      {onDelete && (
                        <Button
                          type="button"
                          onClick={() => onDelete(row)}
                          variant="destructive"
                          size="sm"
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

      {pages > 1 && (
        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {currentPage} of {pages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage === pages}
            onClick={() => setPage(currentPage + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
