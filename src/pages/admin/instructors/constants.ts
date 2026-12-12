import type { Field } from "@/components/admin/EditModal";

export const FIELDS: Field[] = [
  { key: "first_name", label: "First name", type: "text", required: true },
  { key: "last_name", label: "Last name", type: "text", required: true },
  { key: "email", label: "Email", type: "email", required: true, disabled: true },
  { key: "bio", label: "Bio", type: "textarea" },
  { key: "expertise", label: "Expertise", type: "text" },
];
