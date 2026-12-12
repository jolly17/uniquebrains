import type { Field } from "@/components/admin/EditModal";

export const FIELDS: Field[] = [
  { key: "title", label: "Title", type: "text", required: true },
  { key: "description", label: "Description", type: "textarea" },
  { key: "session_date", label: "Date and time", type: "datetime-local", required: true },
  { key: "meeting_link", label: "Meeting link", type: "url" },
  {
    key: "status",
    label: "Status",
    type: "select",
    required: true,
    options: [
      { value: "scheduled", label: "Scheduled" },
      { value: "in_progress", label: "In progress" },
      { value: "completed", label: "Completed" },
      { value: "cancelled", label: "Cancelled" },
    ],
  },
];
