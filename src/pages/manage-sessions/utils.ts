import type { Session } from "@/apis/teaching";
import { DAY_NAMES } from "@/services/sessionService";

export const byDate = (a: Session, b: Session) =>
  +new Date(a.session_date) - +new Date(b.session_date);
export const isoDay = (d: Date) => d.toISOString().split("T")[0];

// first date on or after `from` that falls on one of the course days, two weeks out at most
export function nextCourseDay(days: string[], from: Date) {
  const d = new Date(from);
  for (let i = 0; i < 14; i++) {
    if (days.includes(DAY_NAMES[d.getDay()])) return isoDay(d);
    d.setDate(d.getDate() + 1);
  }
  return "";
}
