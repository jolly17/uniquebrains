import type { CourseDetailsValues } from "@/schema/course";
import type { Course } from "./types";

export const toDraft = (c: Course): CourseDetailsValues => ({
  title: c.title || "",
  description: c.description || "",
  category: c.category || "",
  ageGroup: c.age_group || "",
  enrollmentLimit: c.enrollment_limit || "",
  sessionDuration: c.session_duration || "",
  sessionTime: c.session_time || "",
  selectedDays: c.selected_days || [],
  timezone: c.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
  meetingLink: c.meeting_link || "",
  endDate: c.end_date || "",
  frequency: c.frequency || "weekly",
});
