import type { ColumnDef } from "@tanstack/react-table";

import type { Row } from "@/components/admin/EditModal";
import { StatusBadge, type Tone } from "@/components/common/StatusBadge";

const BADGE: Record<string, Tone> = {
  scheduled: "info",
  in_progress: "neutral",
  completed: "good",
  cancelled: "bad",
};

export const columns: ColumnDef<Row>[] = [
  { accessorKey: "title", header: "Title" },
  { accessorKey: "course_title", header: "Course" },
  {
    accessorKey: "session_date",
    header: "Date",
    cell: ({ row }) =>
      row.original.session_date
        ? new Date(row.original.session_date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "-",
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.original.status || "scheduled";
      return <StatusBadge tone={BADGE[status]}>{status.replace("_", " ")}</StatusBadge>;
    },
  },
  {
    accessorKey: "meeting_link",
    header: "Meeting link",
    cell: ({ row }) =>
      row.original.meeting_link ? (
        <a
          href={row.original.meeting_link}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Join
        </a>
      ) : (
        <span className="text-sm text-muted-foreground italic">No link</span>
      ),
  },
];
