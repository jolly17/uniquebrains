import { supabase } from "@/lib/supabase";
import {
  callFunction,
  checkCourseAccess,
  isValidUrl,
  meetingLink,
  requireOwnCourse,
  WITH_LINK,
} from "@/services/shared";
import { parseDay, zonedTime } from "@/utils/timezoneUtils";

export async function getCourseSessions(courseId: string, userId: string) {
  if (!courseId || !userId) throw new Error("Course ID and user ID are required");
  if (!(await checkCourseAccess(courseId, userId))) {
    throw new Error("Unauthorized: You do not have access to this course");
  }

  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .eq("course_id", courseId)
    .order("session_date", { ascending: true });
  if (error) throw new Error(`Failed to fetch sessions: ${error.message}`);
  return data || [];
}

type SessionInput = {
  title: string;
  session_date: string;
  description?: string;
  duration_minutes?: number;
  duration?: number;
  student_id?: string | null;
  [extra: string]: unknown;
};

// meeting link and timezone live on the course, not the session
export async function createSession(courseId: string, input: SessionInput, instructorId: string) {
  return (await createSessions(courseId, [input], instructorId))[0];
}

// many sessions in one insert, one ownership check
export async function createSessions(
  courseId: string,
  inputs: SessionInput[],
  instructorId: string,
) {
  if (!courseId || !instructorId) throw new Error("Course ID and instructor ID are required");
  await requireOwnCourse(
    courseId,
    instructorId,
    "You can only create sessions for your own courses",
  );
  if (inputs.some((i) => !i.title || !i.session_date)) {
    throw new Error("Session title and date are required");
  }

  const { data, error } = await supabase
    .from("sessions")
    .insert(
      inputs.map((input) => ({
        course_id: courseId,
        title: input.title.trim(),
        description: input.description?.trim() || "",
        session_date: new Date(input.session_date).toISOString(),
        duration_minutes: input.duration_minutes || input.duration || 60,
        student_id: input.student_id || null,
        status: "scheduled",
      })),
    )
    .select();
  if (error) throw new Error(`Failed to create session: ${error.message}`);
  return data ?? [];
}

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

type CourseSchedule = {
  selected_days?: string[] | null;
  session_time?: string | null;
  session_duration?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  has_end_date?: boolean | null;
  meeting_link?: string | null;
  timezone?: string | null;
};

// sessions from the course schedule, open ended courses get the first 5
export async function createScheduledSessions(
  courseId: string,
  c: CourseSchedule,
  instructorId: string,
) {
  const [h, m] = (c.session_time ?? "").split(":");
  const end = c.has_end_date && c.end_date ? parseDay(c.end_date) : null;
  const max = end ? 1000 : 5;
  const dates: Date[] = [];
  const day = parseDay(c.start_date ?? "");
  for (let scanned = 0; dates.length < max && scanned < 730 && (!end || day <= end); scanned++) {
    if (c.selected_days?.includes(DAY_NAMES[day.getDay()])) {
      dates.push(zonedTime(day, parseInt(h), parseInt(m), c.timezone));
    }
    day.setDate(day.getDate() + 1);
  }
  if (!dates.length) return [];
  return createSessions(
    courseId,
    dates.map((at, i) => ({
      title: `Session ${i + 1} Topics`,
      description: "",
      session_date: at.toISOString(),
      duration: c.session_duration || 60,
      meeting_link: c.meeting_link || "",
      student_id: null,
    })),
    instructorId,
  );
}

type Instructor = { full_name?: string; email?: string } | null;

export async function updateSession(
  sessionId: string,
  updates: Record<string, unknown> & {
    title?: string;
    session_date?: string;
    duration_minutes?: number;
    meeting_link?: string;
  },
  instructorId: string,
) {
  if (!sessionId || !instructorId) throw new Error("Session ID and instructor ID are required");

  const { data: session, error: fetchError } = await supabase
    .from("sessions")
    .select("id, title, session_date, duration_minutes, course_id, courses!inner(instructor_id)")
    .eq("id", sessionId)
    .single();
  if (fetchError) throw new Error(`Session not found: ${fetchError.message}`);
  if ((session.courses as unknown as { instructor_id: string }).instructor_id !== instructorId) {
    throw new Error("Unauthorized: You can only update sessions for your own courses");
  }

  // only needed for the notification email, so a failure here isn't fatal
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select(`title, meeting_link, timezone, profiles!instructor_id(full_name), ${WITH_LINK}`)
    .eq("id", session.course_id)
    .single();
  if (courseError) console.error("Error fetching course details for notification:", courseError);

  if (updates.meeting_link && !isValidUrl(updates.meeting_link)) {
    throw new Error("Invalid meeting link URL");
  }

  const changes = { ...updates };
  if (changes.session_date) changes.session_date = new Date(changes.session_date).toISOString();
  // compare timestamps, the db and the form format dates differently
  const scheduleChanged =
    !!changes.session_date && +new Date(session.session_date) !== +new Date(changes.session_date);

  const { data: updated, error } = await supabase
    .from("sessions")
    .update(changes)
    .eq("id", sessionId)
    .select()
    .single();
  if (error) throw new Error(`Failed to update session: ${error.message}`);

  if (scheduleChanged && course) {
    const instructor = course.profiles as unknown as Instructor;
    sendSessionUpdatedEmails({
      sessionId: session.id,
      sessionTitle: updates.title || session.title,
      courseId: session.course_id,
      courseTitle: course.title,
      instructorName: instructor?.full_name || "Instructor",
      meetingLink: meetingLink(course),
      timezone: course.timezone || "UTC",
      oldSessionDate: session.session_date,
      newSessionDate: changes.session_date,
      newDurationMinutes: updates.duration_minutes || session.duration_minutes || 60,
    }).catch((err) => console.error("Failed to send session update notification emails:", err));
  } else if (scheduleChanged) {
    console.warn("Schedule changed but could not fetch course data for email notification");
  }
  return updated;
}

export async function deleteSession(sessionId: string, instructorId: string) {
  if (!sessionId || !instructorId) throw new Error("Session ID and instructor ID are required");

  const { data: session, error: fetchError } = await supabase
    .from("sessions")
    .select(
      "id, course_id, title, session_date, courses!inner(instructor_id, title, profiles!instructor_id(full_name))",
    )
    .eq("id", sessionId)
    .single();
  if (fetchError) throw new Error(`Session not found: ${fetchError.message}`);
  const course = session.courses as unknown as {
    instructor_id: string;
    title: string;
    profiles: { full_name: string };
  };
  if (course.instructor_id !== instructorId) {
    throw new Error("Unauthorized: You can only delete sessions for your own courses");
  }

  const { error } = await supabase.from("sessions").delete().eq("id", sessionId);
  if (error) throw new Error(`Failed to delete session: ${error.message}`);

  callFunction("send-session-deleted-email", {
    sessionTitle: session.title,
    sessionDate: session.session_date,
    courseId: session.course_id,
  }).catch((err) => console.error("Failed to send session deletion emails:", err));
  return true;
}

async function sendSessionUpdatedEmails(data: { courseId: string } & Record<string, unknown>) {
  await callFunction("send-session-updated-email", data);
}
