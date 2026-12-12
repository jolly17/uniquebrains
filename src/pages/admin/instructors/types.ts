import type { Row } from "@/components/admin/EditModal";

export type Instructor = Row & {
  id: string;
  first_name: string;
  last_name: string;
  is_suspended?: boolean;
  courses_count?: number;
};
