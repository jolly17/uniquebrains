import type { ColumnDef } from "@tanstack/react-table";

import { StatusBadge } from "@/components/common/StatusBadge";

import type { Course } from "./types";
import { published } from "./utils";

export const columns: ColumnDef<Course>[] = [
  { accessorKey: "title", header: "Title" },
  { accessorKey: "instructor_name", header: "Instructor" },
  { accessorKey: "category", header: "Category" },
  {
    accessorKey: "is_published",
    header: "Status",
    cell: ({ row }) => (
      <StatusBadge tone={published(row.original.is_published)}>
        {row.original.is_published ? "Published" : "Draft"}
      </StatusBadge>
    ),
  },
  { accessorKey: "enrollment_count", header: "Enrollments" },
  {
    accessorKey: "created_at",
    header: "Created",
    cell: ({ row }) =>
      row.original.created_at
        ? new Date(row.original.created_at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "-",
  },
];
