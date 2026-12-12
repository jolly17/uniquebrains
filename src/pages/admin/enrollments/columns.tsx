import type { ColumnDef } from "@tanstack/react-table";

import { StatusBadge } from "@/components/common/StatusBadge";

import { Tags } from "./components/tags";
import { TONE } from "./constants";
import type { Enrollment } from "./types";

export const columns: ColumnDef<Enrollment>[] = [
  {
    accessorKey: "student_name",
    header: "Student",
    cell: ({ row }) => (
      <div className="flex flex-col gap-1">
        <span className="font-semibold text-foreground">{row.original.student_name}</span>
        <span className="text-sm text-muted-foreground">{row.original.student_email}</span>
      </div>
    ),
  },
  { accessorKey: "course_title", header: "Course" },
  { accessorKey: "instructor_name", header: "Instructor" },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <StatusBadge tone={TONE[row.original.status!]}>{row.original.status}</StatusBadge>
    ),
  },
  {
    accessorKey: "neurodiversity_profile",
    header: "Neurodiversity",
    cell: ({ row }) => (
      <Tags
        items={row.original.neurodiversity_profile}
        className="bg-primary text-primary-foreground"
      />
    ),
  },
  {
    accessorKey: "interests",
    header: "Interests",
    cell: ({ row }) => (
      <Tags items={row.original.interests} className="bg-secondary text-secondary-foreground" />
    ),
  },
  {
    accessorKey: "created_at",
    header: "Enrolled",
    cell: ({ row }) =>
      new Date(row.original.created_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }),
  },
];
