import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "react-router-dom";

import { StatusBadge, type Tone } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import type { Report } from "@/services/reportService";

const TONE: Record<Report["status"], Tone> = {
  open: "info",
  resolved: "good",
  dismissed: "neutral",
};

const when = (v: string) =>
  new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

type Handlers = {
  onResolve: (row: Report) => void;
  onDismiss: (row: Report) => void;
};

export function getColumns({ onResolve, onDismiss }: Handlers): ColumnDef<Report>[] {
  return [
    { accessorKey: "target_kind", header: "Kind" },
    {
      accessorKey: "reason",
      header: "Reason",
      cell: ({ row: { original: r } }) => (
        <div className="flex max-w-sm flex-col gap-1">
          <span>{r.reason}</span>
          {r.link && (
            <Link to={r.link} className="text-sm underline underline-offset-4">
              Open the page
            </Link>
          )}
        </div>
      ),
    },
    {
      id: "reporter",
      header: "Reported by",
      accessorFn: (r) => `${r.reporter?.first_name ?? ""} ${r.reporter?.last_name ?? ""}`.trim(),
      cell: ({ row: { original: r } }) => (
        <div className="flex flex-col gap-1">
          <span>
            {r.reporter?.first_name} {r.reporter?.last_name}
          </span>
          <span className="text-sm text-muted-foreground">{r.reporter?.email}</span>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row: { original: r } }) => (
        <StatusBadge tone={TONE[r.status]}>{r.status}</StatusBadge>
      ),
    },
    {
      accessorKey: "created_at",
      header: "Sent",
      cell: ({ row }) => when(row.original.created_at),
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row: { original: r } }) =>
        r.status === "open" ? (
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => onResolve(r)}>
              Resolve
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => onDismiss(r)}>
              Dismiss
            </Button>
          </div>
        ) : null,
    },
  ];
}
