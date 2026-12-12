import type { Row } from "@/components/admin/EditModal";

import type { STATUSES } from "./constants";

export type Enrollment = Row & {
  id: string;
  course_id?: string;
  course_title?: string;
  student_name?: string;
  student_email?: string;
  status?: string;
};

export type Status = keyof typeof STATUSES;
