import type { ColumnDef } from "@tanstack/react-table";

import type { Row } from "@/components/admin/EditModal";

export const columns: ColumnDef<Row>[] = [
  {
    accessorKey: "first_name",
    header: "Name",
    cell: ({ row }) => `${row.original.first_name} ${row.original.last_name}`,
  },
  { accessorKey: "email", header: "Email" },
  { accessorKey: "enrollments_count", header: "Enrollments" },
  {
    accessorKey: "created_at",
    header: "Joined",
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
