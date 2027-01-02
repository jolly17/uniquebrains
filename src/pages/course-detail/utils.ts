import { type ReactNode } from "react";

import {
  convertToLocalTime,
  formatTimeWithTimezone,
  getUserTimezone,
  isSameTimezone,
  parseDay,
} from "@/utils/timezoneUtils";

import { type Course } from "./types";

const showDate = (d: string) => parseDay(d).toLocaleDateString("en-US");

// facts for the schedule card, empty for self-paced and unknown course types
export function scheduleFacts(course: Course): [string, ReactNode][] {
  if (course.isSelfPaced) return [];
  if (course.course_type === "one-on-one") {
    return [["Schedule", "To be discussed between instructor and student after enrollment"]];
  }
  if (course.course_type !== "group") return [];

  const converted = !!course.timezone && !isSameTimezone(course.timezone, getUserTimezone());
  const time = course.session_time
    ? formatTimeWithTimezone(
        converted
          ? convertToLocalTime(course.session_time, course.timezone ?? "")
          : course.session_time,
      ) + (converted ? " (converted to your timezone)" : "")
    : "Not set";
  const facts: [string, ReactNode][] = [
    ["Days", course.selected_days?.join(", ") || "Not set"],
    ["Time", time],
    ["Duration", `${course.session_duration} minutes`],
    ["Frequency", course.frequency || "weekly"],
  ];
  if (course.start_date) facts.push(["Start date", showDate(course.start_date)]);
  if (course.has_end_date && course.end_date) facts.push(["End date", showDate(course.end_date)]);
  return facts;
}
