import { createEvents } from "ics";

export type CalendarSession = {
  id: string;
  title?: string | null;
  session_date: string;
  duration_minutes?: number | null;
};

// one .ics file holding every session passed in
export function sessionsToIcs(sessions: CalendarSession[], course: string, link?: string | null) {
  // only real web links, ics rejects anything else
  const url = link && /^https?:\/\/\S+$/i.test(link) ? link : undefined;
  const { error, value } = createEvents(
    sessions.map((s) => ({
      uid: `${s.id}@uniquebrains.org`,
      productId: "uniquebrains.org",
      title: s.title ? `${course}: ${s.title}` : course,
      start: new Date(s.session_date).getTime(),
      duration: { minutes: s.duration_minutes || 60 },
      location: url,
      url,
    })),
  );
  if (error || !value) throw error ?? new Error("Couldn't build the calendar file");
  return value;
}

export function downloadIcs(filename: string, contents: string) {
  const href = URL.createObjectURL(new Blob([contents], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href, download: filename });
  a.click();
  URL.revokeObjectURL(href);
}
