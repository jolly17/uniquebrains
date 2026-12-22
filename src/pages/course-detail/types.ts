import { type ComponentProps } from "react";

import { type CourseSummary } from "@/components/CourseCard";
import { SessionList } from "@/components/SessionList";

export type Course = CourseSummary & {
  instructor_id: string;
  instructorAvatar?: string | null;
  status?: string;
  instructorExpertise?: string[];
  isSelfPaced?: boolean;
  course_type?: string;
  selected_days?: string[];
  session_time?: string;
  timezone?: string;
  session_duration?: number;
  frequency?: string;
  start_date?: string;
  has_end_date?: boolean;
  end_date?: string;
  meeting_link?: string;
  paymentInstructions?: string;
  sessions?: ComponentProps<typeof SessionList>["sessions"];
};
