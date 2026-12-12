import type { Row } from "@/components/admin/EditModal";

export type Course = Row & {
  id: string;
  title: string;
  instructor_name?: string;
  category?: string;
  is_published: boolean;
  enrollment_count?: number;
};
