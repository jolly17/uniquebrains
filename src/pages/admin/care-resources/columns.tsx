import type { ColumnDef } from "@tanstack/react-table";

import type { UploadError } from "@/services/bulkUploadService";

const head = "bg-muted px-3 font-semibold";
const meta = { headClass: head, cellClass: "px-3" };

export const errorColumns: ColumnDef<UploadError>[] = [
  { accessorKey: "row", header: "Row", meta },
  { accessorKey: "name", header: "Name", meta },
  { accessorKey: "address", header: "Address", meta },
  {
    accessorKey: "error",
    header: "Error",
    meta: { headClass: head, cellClass: "px-3 whitespace-normal text-destructive" },
  },
];
