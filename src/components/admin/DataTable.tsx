import { useMemo, useState, type ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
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

const CONTROL_BTN =
  "flex cursor-pointer items-center gap-1.5 rounded-lg border border-(--border-color) bg-white px-4 py-2 text-[0.875rem] font-medium whitespace-nowrap text-(--text-primary) transition-all duration-200";
const PAGE_BTN =
  "cursor-pointer rounded-md border border-(--border-color) bg-white px-4 py-2 font-medium transition-all duration-200 enabled:hover:border-(--primary-color) enabled:hover:bg-(--primary-color) enabled:hover:text-white disabled:cursor-not-allowed disabled:opacity-50";
// the topics page restyled every edit/delete button, this one included
const ACTION_BTN =
  "cursor-pointer rounded-md border-none px-4 py-2 text-[0.875rem] font-medium whitespace-nowrap text-white transition-all duration-200 max-md:w-full";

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
  const start = (page - 1) * PER_PAGE;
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
      <div className="overflow-hidden rounded-xl border border-(--border-color) bg-white p-6 dark:bg-[#1f2937]">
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
    <div className="overflow-hidden rounded-xl border border-(--border-color) bg-white dark:bg-[#1f2937]">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-(--border-color) p-6 max-md:flex-col max-md:items-stretch">
        <div className="flex flex-1 flex-wrap items-center gap-4 max-md:flex-col">
          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="max-w-[400px] min-w-[200px] flex-1 rounded-lg border border-(--border-color) bg-white px-4 py-3 text-[0.95rem] focus:border-(--primary-color) focus:outline-none max-md:max-w-full"
          />
          {filters.length > 0 && (
            <div className="flex flex-wrap items-center gap-4">
              {filters.map((f) => (
                <div key={f.key} className="flex items-center gap-2">
                  <label
                    htmlFor={`filter-${f.key}`}
                    className="text-[0.875rem] font-medium whitespace-nowrap text-(--text-primary)"
                  >
                    {f.label}:
                  </label>
                  <select
                    id={`filter-${f.key}`}
                    value={active[f.key] || ""}
                    onChange={(e) => {
                      setActive((a) => ({ ...a, [f.key]: e.target.value }));
                      setPage(1);
                    }}
                    className="min-w-[150px] cursor-pointer rounded-md border border-(--border-color) bg-white px-3 py-2 text-[0.875rem] focus:border-(--primary-color) focus:outline-none"
                  >
                    <option value="">All</option>
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-4 max-md:justify-between">
          <button
            type="button"
            title="Export filtered data to CSV"
            disabled={rows.length === 0}
            onClick={() => exportCsv(columns as Column[], rows, exportFilename)}
            className={cn(
              CONTROL_BTN,
              "enabled:hover:border-[#16a34a] enabled:hover:bg-[#f0fdf4] enabled:hover:text-[#16a34a] disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            📥 Export CSV
          </button>
          <div className="text-[0.875rem] whitespace-nowrap text-(--text-secondary)">
            Showing {rows.length === 0 ? 0 : start + 1}-{Math.min(start + PER_PAGE, rows.length)} of{" "}
            {rows.length}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse [&_td]:border-t [&_td]:border-(--border-color) [&_td]:px-6 [&_td]:py-4 [&_td]:text-(--text-primary) max-md:[&_td]:px-4 max-md:[&_td]:py-3 max-md:[&_td]:text-[0.875rem] [&_th]:px-6 [&_th]:py-4 [&_th]:text-left [&_th]:text-[0.875rem] [&_th]:font-semibold [&_th]:tracking-[0.05em] [&_th]:text-(--text-primary) [&_th]:uppercase max-md:[&_th]:px-4 max-md:[&_th]:py-3">
          <thead className="bg-[#f9fafb] dark:bg-[#111827] dark:[&_th]:bg-[#111827] dark:[&_th]:text-[#e5e7eb]">
            <tr>
              {columns.map((c) => {
                const on = sort.key === c.key;
                return (
                  <th
                    key={c.key}
                    title={`Sort by ${c.label}`}
                    onClick={() => toggleSort(c.key)}
                    className={cn(
                      "group cursor-pointer transition-[background] duration-150 select-none hover:bg-[#f3f4f6] dark:hover:bg-[#374151]",
                      on && "bg-[#eef2ff] text-[#4f46e5]! hover:bg-[#eef2ff]",
                    )}
                  >
                    {/* the old site header's .header-content padding and width leaked in here */}
                    <span className="mx-auto flex max-w-[1200px] items-center justify-between gap-1 px-8 py-4 max-md:px-4 max-md:py-3">
                      {c.label}
                      <span
                        className={cn(
                          "text-[0.75rem] opacity-40 transition-opacity duration-150 group-hover:opacity-100 max-md:hidden",
                          on && "text-[#4f46e5] opacity-100",
                        )}
                      >
                        {!on ? " ↕" : sort.dir === 1 ? " ↑" : " ↓"}
                      </span>
                    </span>
                  </th>
                );
              })}
              {actions && <th>Actions</th>}
            </tr>
          </thead>
          <tbody className="[&>tr:hover]:bg-[#f9fafb] dark:[&>tr:hover]:bg-[#374151]">
            {shown.length === 0 ? (
              <tr>
                {/* display:flex from the analytics empty box leaked onto this cell, so colSpan never took */}
                <td
                  colSpan={columns.length + (actions ? 1 : 0)}
                  className="flex h-[250px] items-center justify-center rounded-lg bg-[#f9fafb] p-12! text-center italic dark:bg-[#111827]"
                >
                  No data found
                </td>
              </tr>
            ) : (
              shown.map((row, i) => (
                <tr key={row.id || i}>
                  {columns.map((c) => (
                    <td key={c.key}>{c.render ? c.render(row[c.key], row) : row[c.key]}</td>
                  ))}
                  {actions && (
                    <td className="flex gap-2 max-md:flex-col">
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(row)}
                          className={cn(
                            ACTION_BTN,
                            "bg-[#4f46e5] hover:bg-[#4338ca] max-md:flex-1",
                          )}
                        >
                          Edit
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(row)}
                          className={cn(ACTION_BTN, "bg-[#ef4444] hover:bg-[#dc2626]")}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-4 border-t border-(--border-color) p-6">
          <button
            type="button"
            className={PAGE_BTN}
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
          <span className="text-[0.875rem] text-(--text-secondary)">
            Page {page} of {pages}
          </span>
          <button
            type="button"
            className={PAGE_BTN}
            disabled={page === pages}
            onClick={() => setPage((p) => Math.min(pages, p + 1))}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
