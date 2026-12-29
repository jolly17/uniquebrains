import { handleSupabaseError } from "@/lib/errorHandler";
import type { AuthorProfile } from "@/components/community/format";
import { addBreadcrumb } from "@/lib/sentry";
import { supabase } from "@/lib/supabase";
import { getFullName } from "@/services/accountService";
import {
  callFunction,
  isValidUrl,
  meetingLink,
  realExpertise,
  requireOwnCourse,
  WITH_LINK,
  SHOWN_NAME,
  withNames,
} from "@/services/shared";
import {
  convertTo24HourFormat,
  convertTo24HourParts,
  inZone,
  parseDay,
  zonedTime,
} from "@/utils/timezoneUtils";

type Row = Record<string, unknown>;
type NameParts = { first_name: string; last_name: string };
const instructorName = (p?: NameParts | null) =>
  [p?.first_name, p?.last_name].filter(Boolean).join(" ") || "Unknown Instructor";

async function nextSession(courseId: string, columns: string) {
  const { data, error } = await supabase
    .from("sessions")
    .select(columns)
    .eq("course_id", courseId)
    .gte("session_date", new Date().toISOString())
    .order("session_date", { ascending: true })
    .limit(1);
  return { session: (data?.[0] as unknown as Row | undefined) ?? null, error };
}

type Rating = { averageRating: number; totalRatings: number };

// ratings for many courses in one query
async function ratingsFor(ids: string[]) {
  const out = new Map<string, Rating>();
  if (!ids.length) return out;
  const { data, error } = await supabase
    .from("reviews")
    .select("course_id, rating")
    .in("course_id", ids)
    .eq("is_published", true);
  if (error) console.error("Error fetching ratings:", error);
  const sums = new Map<string, number[]>();
  for (const r of (data ?? []) as { course_id: string; rating: number }[]) {
    sums.set(r.course_id, [...(sums.get(r.course_id) ?? []), r.rating]);
  }
  for (const [id, list] of sums) {
    const avg = list.reduce((a, b) => a + b, 0) / list.length;
    out.set(id, { averageRating: Math.round(avg * 10) / 10, totalRatings: list.length });
  }
  return out;
}

const NO_RATING: Rating = { averageRating: 0, totalRatings: 0 };

type ScheduleEmail = {
  courseId: string;
  courseTitle: string;
  instructorName: string;
  meetingLink?: string;
  timezone: string;
  oldNextSessionDate: string | null;
  newDuration?: number | string;
};

// tells enrolled students about a course wide schedule change, using the next session as the example
async function sendCourseScheduleChangeEmails(data: ScheduleEmail) {
  try {
    const { session: next } = await nextSession(
      data.courseId,
      "id, title, session_date, duration_minutes",
    );
    if (!next) return;

    await callFunction("send-session-updated-email", {
      sessionId: next.id,
      sessionTitle: `All future sessions (next: ${next.title})`,
      courseId: data.courseId,
      courseTitle: data.courseTitle,
      instructorName: data.instructorName,
      meetingLink: data.meetingLink,
      timezone: data.timezone,
      oldSessionDate: data.oldNextSessionDate || next.session_date,
      newSessionDate: next.session_date,
      newDurationMinutes: next.duration_minutes || data.newDuration || 60,
    });
  } catch (error) {
    console.error("Error sending course schedule change emails:", error);
  }
}

async function savePaymentInstructions(courseId: string, instructions: string) {
  const { error } = await supabase
    .from("course_payment")
    .upsert({ course_id: courseId, instructions: instructions.trim() });
  if (error) throw new Error(`Failed to save payment details: ${error.message}`);
}

type CourseInput = {
  title: string;
  description: string;
  category: string;
  courseType: string;
  price?: string | number;
  currency?: string;
  paymentInstructions?: string;
  ageGroup?: string;
  sessionDuration?: string | number;
  enrollmentLimit?: string | number;
  isSelfPaced?: boolean;
  timezone?: string;
  meetingLink?: string;
  startDate?: string;
  endDate?: string | null;
  hasEndDate?: boolean;
  sessionTime?: string | null;
  selectedDays?: string[];
  frequency?: string;
};

export async function createCourse(input: CourseInput, user: { id: string } | null) {
  if (!user) throw new Error("Authentication required to create a course");
  for (const field of ["title", "description", "category", "courseType"] as const) {
    if (!input[field]) throw new Error(`${field} is required`);
  }
  if (input.meetingLink && !isValidUrl(input.meetingLink)) {
    throw new Error("Meeting link must be a valid HTTP or HTTPS URL");
  }

  const { data: course, error } = await supabase
    .from("courses")
    .insert([
      {
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        age_group: input.ageGroup || "All ages",
        course_type: input.courseType,
        price: Number(input.price) || 0,
        currency: input.currency || "USD",
        session_duration: input.sessionDuration ? parseInt(String(input.sessionDuration)) : null,
        enrollment_limit: input.enrollmentLimit ? parseInt(String(input.enrollmentLimit)) : null,
        is_self_paced: input.isSelfPaced || false,
        instructor_id: user.id,
        // new courses go live straight away
        status: "published",
        is_published: true,
        timezone: input.timezone || "America/New_York",
        meeting_link: input.meetingLink || null,
        start_date: input.startDate || null,
        end_date: input.endDate || null,
        has_end_date: input.hasEndDate || false,
        session_time: convertTo24HourFormat(input.sessionTime),
        selected_days: input.selectedDays || null,
        frequency: input.frequency || "weekly",
      },
    ])
    .select()
    .single();
  if (error) throw new Error(`Failed to create course: ${error.message}`);

  if (Number(input.price) > 0 && input.paymentInstructions) {
    try {
      await savePaymentInstructions(course.id, input.paymentInstructions);
    } catch (e) {
      // no half made paid course, the form can just be sent again
      await supabase.from("courses").delete().eq("id", course.id);
      throw e;
    }
  }

  // one-off events can skip picking days, recurring ones need them
  let sessions: Row[] = [];
  if (
    input.courseType === "group" &&
    !input.isSelfPaced &&
    input.startDate &&
    (input.frequency === "never" || (input.selectedDays?.length ?? 0) > 0)
  ) {
    sessions = await createCourseSessions(course.id, input as Schedule);
  }

  return {
    course,
    sessions,
    message: "Course created and published successfully! Students can now enroll.",
  };
}

type Schedule = {
  startDate: string;
  endDate?: string | null;
  hasEndDate?: boolean;
  selectedDays?: string[] | null;
  sessionTime?: string | null;
  sessionDuration?: string | number | null;
  frequency?: string | null;
  timezone?: string | null;
};

const weekday = (d: Date) => d.toLocaleDateString("en-US", { weekday: "long" });
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

async function createCourseSessions(courseId: string, schedule: Schedule) {
  if (!schedule.sessionTime) {
    console.error("Session time is required to create sessions");
    return [];
  }
  if (!schedule.sessionDuration) {
    console.error("Session duration is required to create sessions");
    return [];
  }

  const { hours, minutes } = convertTo24HourParts(schedule.sessionTime);
  const duration = parseInt(String(schedule.sessionDuration));
  const sessionOn = (day: Date, title: string) => {
    const at = zonedTime(day, hours, minutes, schedule.timezone);
    return {
      course_id: courseId,
      title,
      description: "",
      session_date: at.toISOString(),
      duration_minutes: duration,
      status: "scheduled",
    };
  };

  const start = parseDay(schedule.startDate);
  const frequency = schedule.frequency || "weekly";
  const days = schedule.selectedDays || [];
  const sessions: ReturnType<typeof sessionOn>[] = [];

  if (frequency === "never") {
    // one-off: a single session on the start date, or one per picked day in the first week
    if (!days.length) sessions.push(sessionOn(start, "Session Topics"));
    const day = new Date(start);
    for (let checked = 0; days.length && sessions.length < days.length && checked < 7; checked++) {
      if (days.includes(weekday(day)))
        sessions.push(sessionOn(day, `Session ${sessions.length + 1} Topics`));
      day.setDate(day.getDate() + 1);
    }
  } else {
    // weekly or biweekly. open ended courses only get their first 5 sessions up front
    const endDate = schedule.hasEndDate && schedule.endDate ? parseDay(schedule.endDate) : null;
    const max = endDate ? 1000 : 5;
    const firstWeek = new Date(start);
    firstWeek.setDate(firstWeek.getDate() - firstWeek.getDay());

    const day = new Date(start);
    while (sessions.length < max && (!endDate || day <= endDate)) {
      const week = new Date(day);
      week.setDate(week.getDate() - week.getDay());
      const onWeek =
        frequency === "weekly" ||
        (frequency === "biweekly" && Math.round((+week - +firstWeek) / WEEK_MS) % 2 === 0);
      if (onWeek && days.includes(weekday(day)))
        sessions.push(sessionOn(day, `Session ${sessions.length + 1} Topics`));
      day.setDate(day.getDate() + 1);
    }
  }

  if (!sessions.length) return [];
  const { data, error } = await supabase.from("sessions").insert(sessions).select();
  if (error) {
    console.error("Error creating sessions:", error);
    return [];
  }
  return data;
}

export async function getInstructorCourses(instructorId: string) {
  if (!instructorId) throw new Error("Instructor ID is required");
  const { data, error } = await supabase
    .from("courses")
    .select(`*, sessions(count), ${WITH_LINK}`)
    .eq("instructor_id", instructorId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Failed to fetch courses: ${error.message}`);
  return (data || []).map((c) => ({ ...c, meeting_link: meetingLink(c) }));
}

// enrollment rows aren't public, counts come from a db function instead
async function enrollmentCounts(ids: string[]) {
  const counts = new Map<string, number>();
  if (!ids.length) return counts;
  const { data, error } = await supabase.rpc("enrollment_counts", { course_ids: ids });
  if (error) console.error("Error fetching enrollment counts:", error);
  for (const row of (data ?? []) as { course_id: string; active: number }[]) {
    counts.set(row.course_id, Number(row.active));
  }
  return counts;
}

// pass an instructor to get just their courses
export async function getAllPublishedCourses(instructorId?: string) {
  addBreadcrumb({ category: "api", message: "Fetching published courses", level: "info" });

  let query = supabase
    .from("courses")
    .select(
      `*, profiles!instructor_id(id, ${SHOWN_NAME}, is_verified_professional, professional_title), sessions(count)`,
    )
    .eq("status", "published")
    .eq("is_published", true);
  if (instructorId) query = query.eq("instructor_id", instructorId);
  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) {
    throw handleSupabaseError(error, { operation: "getAllPublishedCourses", table: "courses" });
  }

  const courses = data || [];
  // display_order wins when the column exists, newest first otherwise
  if (courses[0]?.display_order !== undefined) {
    courses.sort((a, b) => {
      const byOrder =
        (a.display_order ?? Number.MAX_SAFE_INTEGER) - (b.display_order ?? Number.MAX_SAFE_INTEGER);
      return byOrder || +new Date(b.created_at) - +new Date(a.created_at);
    });
  }

  const ids = courses.map((c) => c.id);
  const [counts, ratings] = await Promise.all([enrollmentCounts(ids), ratingsFor(ids)]);
  return courses.map((course) => ({
    ...course,
    instructorName: instructorName(course.profiles),
    instructorAvatar: (course.profiles?.avatar_url as string | null) ?? null,
    instructorVerified: !!course.profiles?.is_verified_professional,
    instructorTitle: (course.profiles?.professional_title as string | null) ?? null,
    currentEnrollment: counts.get(course.id) ?? 0,
    totalSessions: course.sessions?.[0]?.count || 0,
    sessionFrequency: course.frequency || "weekly",
    ...(ratings.get(course.id) ?? NO_RATING),
  }));
}

export type CourseReview = {
  id: string;
  course_id: string;
  rating: number;
  comment: string;
  created_at: string;
  reply?: string | null;
  reply_at?: string | null;
  profiles: AuthorProfile;
  courses: { title: string } | null;
};

export async function getAllInstructorCourseIds(instructorId: string) {
  if (!instructorId) return [] as string[];
  const { data, error } = await supabase
    .from("courses")
    .select("id")
    .eq("instructor_id", instructorId);
  if (error) return [];
  return (data ?? []).map((c: { id: string }) => c.id);
}

// reviews are a nice-to-have, so an error just means none
export async function getReviewsForCourses(courseIds: string[]) {
  if (!courseIds.length) return [];
  const { data, error } = await supabase
    .from("reviews")
    .select(
      `*, profiles:student_id (id, ${SHOWN_NAME}, community_handle, identity_mode, public_name), courses:course_id (id, title)`,
    )
    .in("course_id", courseIds)
    .eq("is_published", true)
    .order("created_at", { ascending: false });
  if (error) return [];
  return (data ?? []) as unknown as CourseReview[];
}

export async function getCourseById(courseId: string) {
  if (!courseId) throw new Error("Course ID is required");

  // signed out visitors have no access to these two tables at all
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const hidden = session ? `, ${WITH_LINK}, course_payment(instructions)` : "";
  const columns = `*, profiles!instructor_id(id, ${SHOWN_NAME}, bio, expertise, is_verified_professional, professional_title), sessions(*)${hidden}`;

  const [{ data: course, error }, counts, ratings] = await Promise.all([
    supabase
      .from("courses")
      // the client can't parse a built string, it's untyped either way
      .select(columns as "*")
      .eq("id", courseId)
      .single(),
    enrollmentCounts([courseId]),
    ratingsFor([courseId]),
  ]);
  if (error) throw new Error(`Failed to fetch course: ${error.message}`);

  // an unpublished course's teacher has no shown name, its own people can still ask
  if (course.profiles && !course.profiles.first_name) {
    const [named] = await withNames([course], "instructor_id");
    course.profiles = named.profiles;
  }

  return {
    ...course,
    meeting_link: meetingLink(course),
    paymentInstructions: (course.course_payment?.instructions as string | undefined) ?? "",
    instructorName: instructorName(course.profiles),
    instructorAvatar: (course.profiles?.avatar_url as string | null) ?? null,
    instructorVerified: !!course.profiles?.is_verified_professional,
    instructorTitle: (course.profiles?.professional_title as string | null) ?? null,
    instructorBio: course.profiles?.bio || "",
    instructorExpertise: realExpertise(course.profiles?.expertise),
    currentEnrollment: counts.get(courseId) ?? 0,
    totalSessions: course.sessions?.length || 0,
    ...(ratings.get(courseId) ?? NO_RATING),
    sessionFrequency: course.frequency || "weekly",
    selectedDays: course.selected_days || [],
    dayTimes: course.session_time ? [course.session_time] : [],
    isSelfPaced: course.is_self_paced || false,
    sessionDuration: course.session_duration || 60,
    enrollmentLimit: course.enrollment_limit || null,
    price: course.price || 0,
  };
}

type CourseUpdates = Row & {
  title?: string;
  session_time?: string | null;
  session_duration?: number | string | null;
  start_date?: string | null;
  end_date?: string | null;
  selected_days?: string[];
  frequency?: string;
  meeting_link?: string;
  timezone?: string;
  payment_instructions?: string;
};

type CurrentCourse = {
  instructor_id: string;
  title: string;
  session_time: string;
  session_duration: number | string;
  start_date: string;
  end_date: string | null;
  selected_days: string[];
  frequency: string;
  meeting_link: string;
  course_links?: unknown;
  timezone: string;
};

export async function updateCourse(courseId: string, updates: CourseUpdates, instructorId: string) {
  if (!courseId || !instructorId) throw new Error("Course ID and instructor ID are required");
  if (updates.meeting_link && !isValidUrl(updates.meeting_link)) {
    throw new Error("Meeting link must be a valid HTTP or HTTPS URL");
  }
  const course = (await requireOwnCourse(
    courseId,
    instructorId,
    "You can only update your own courses",
    `instructor_id, title, session_time, session_duration, start_date, end_date, selected_days, frequency, meeting_link, timezone, ${WITH_LINK}`,
  )) as unknown as CurrentCourse;

  const timeChanged = !!updates.session_time && updates.session_time !== course.session_time;
  const durationChanged =
    !!updates.session_duration && updates.session_duration !== course.session_duration;
  const zoneChanged =
    !!updates.timezone && !!course.timezone && updates.timezone !== course.timezone;
  // start, end, days or frequency changing means rebuilding every future session.
  // time or duration alone just shifts the ones already there
  const regenerate =
    (!!updates.start_date && updates.start_date !== course.start_date) ||
    ("end_date" in updates && updates.end_date !== course.end_date) ||
    (!!updates.selected_days &&
      JSON.stringify(updates.selected_days) !== JSON.stringify(course.selected_days ?? [])) ||
    (!!updates.frequency && updates.frequency !== (course.frequency || "weekly"));
  const shift = !regenerate && (timeChanged || durationChanged || zoneChanged);
  const scheduleChanged = regenerate || shift;

  const oldNextSessionDate = scheduleChanged
    ? (((await nextSession(courseId, "session_date")).session?.session_date as string) ?? null)
    : null;

  // saved first so a price never shows up without them
  const { payment_instructions, ...fields } = updates;
  if (payment_instructions?.trim()) await savePaymentInstructions(courseId, payment_instructions);

  const { data: updated, error } = await supabase
    .from("courses")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", courseId)
    .select()
    .single();
  if (error) throw new Error(`Failed to update course: ${error.message}`);

  const now = new Date().toISOString();
  if (regenerate) {
    const { error: deleteError } = await supabase
      .from("sessions")
      .delete()
      .eq("course_id", courseId)
      .gte("session_date", now);
    if (deleteError) console.error("Error deleting future sessions:", deleteError);
    else {
      const schedule: Schedule = {
        startDate: updates.start_date || course.start_date,
        endDate: updates.end_date !== undefined ? updates.end_date : course.end_date,
        hasEndDate: updates.end_date !== undefined ? !!updates.end_date : !!course.end_date,
        selectedDays: updates.selected_days || course.selected_days,
        sessionTime: updates.session_time || course.session_time,
        sessionDuration: updates.session_duration || course.session_duration,
        frequency: updates.frequency || course.frequency,
        timezone: updates.timezone || course.timezone,
      };
      if (schedule.startDate && schedule.selectedDays?.length) {
        await createCourseSessions(courseId, schedule);
      }
    }
  } else if (shift) {
    const { data: future, error: fetchError } = await supabase
      .from("sessions")
      .select("*")
      .eq("course_id", courseId)
      .gte("session_date", now);
    if (fetchError) console.error("Error fetching sessions:", fetchError);
    else if (future?.length) {
      const results = await Promise.all(
        future.map((s) => {
          let date = new Date(s.session_date);
          const time = updates.session_time || course.session_time;
          if ((timeChanged || zoneChanged) && time) {
            const [h, m] = time.split(":");
            const day = inZone(date, course.timezone);
            date = zonedTime(day, parseInt(h), parseInt(m), updates.timezone || course.timezone);
          }
          return supabase
            .from("sessions")
            .update({
              session_date: date.toISOString(),
              updated_at: new Date().toISOString(),
              ...(durationChanged ? { duration_minutes: updates.session_duration } : {}),
            })
            .eq("id", s.id);
        }),
      );
      const failed = results.filter((r) => r.error);
      if (failed.length) console.error("Some sessions failed to update:", failed);
    }
  }

  if (scheduleChanged) {
    sendCourseScheduleChangeEmails({
      courseId,
      courseTitle: updates.title || course.title,
      instructorName: (await getFullName(instructorId).catch(() => "")) || "Instructor",
      meetingLink: updates.meeting_link || meetingLink(course) || undefined,
      timezone: updates.timezone || course.timezone || "UTC",
      oldNextSessionDate,
      newDuration: updates.session_duration || course.session_duration,
    });
  }
  return updated;
}

export async function deleteCourse(courseId: string, instructorId: string) {
  if (!courseId || !instructorId) throw new Error("Course ID and instructor ID are required");
  await requireOwnCourse(courseId, instructorId, "You can only delete your own courses");

  const { data: enrollments, error: enrollmentError } = await supabase
    .from("enrollments")
    .select("id")
    .eq("course_id", courseId)
    .neq("status", "dropped")
    .limit(1);
  if (enrollmentError) throw new Error(`Failed to check enrollments: ${enrollmentError.message}`);
  if (enrollments?.length) {
    throw new Error("Cannot delete course with active enrollments. Please contact students first.");
  }

  // related rows go with it via cascade
  const { error } = await supabase.from("courses").delete().eq("id", courseId);
  if (error) throw new Error(`Failed to delete course: ${error.message}`);
  return true;
}
