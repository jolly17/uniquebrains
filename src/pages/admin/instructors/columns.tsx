import type { ColumnDef } from "@tanstack/react-table";

import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";

import type { Instructor } from "./types";

const joined = (v?: string) =>
  v
    ? new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "-";

export function getColumns(onToggle: (row: Instructor) => void): ColumnDef<Instructor>[] {
  return [
    {
      accessorKey: "first_name",
      header: "Name",
      cell: ({ row: { original: row } }) => (
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-foreground">
            {row.first_name} {row.last_name}
          </span>
          {row.is_suspended && <StatusBadge tone="bad">Suspended</StatusBadge>}
        </div>
      ),
    },
    { accessorKey: "email", header: "Email" },
    { accessorKey: "courses_count", header: "Courses" },
    { accessorKey: "students_taught", header: "Students taught" },
    {
      accessorKey: "created_at",
      header: "Joined",
      cell: ({ row }) => joined(row.original.created_at),
    },
    {
      accessorKey: "id",
      header: "Actions",
      cell: ({ row: { original: row } }) => (
        <div className="flex gap-2">
          <Button
            type="button"
            title={row.is_suspended ? "Show their courses again" : "Hide their courses"}
            onClick={(e) => {
              e.stopPropagation();
              onToggle(row);
            }}
            variant={row.is_suspended ? "outline" : "destructive"}
            size="sm"
          >
            {row.is_suspended ? "Unsuspend" : "Suspend"}
          </Button>
        </div>
      ),
    },
  ];
}
