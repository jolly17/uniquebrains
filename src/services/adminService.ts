import { supabase } from "@/lib/supabase";
import { allRows, callFunction, namesById, withNames } from "@/services/shared";

type Row = Record<string, unknown>;
type NameParts = { first_name: string; last_name: string } | null | undefined;
const nameOf = (p: NameParts, fallback = "Unknown") =>
  p ? `${p.first_name} ${p.last_name}`.trim() : fallback;
const profilesById = (ids: string[]) => namesById(ids, "profile_details");
const now = () => new Date().toISOString();

async function list(table: string, select: string, what: string, filter?: [string, string]) {
  // private columns only come through the rpc. select is a plain string, so no row types
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query: any =
    table === "profiles"
      ? supabase.rpc("profile_details").select(select)
      : supabase.from(table).select(select);
  if (filter) query = query.eq(...filter);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await allRows<any, { message: string }>(
    query
      .order(table === "sessions" ? "session_date" : "created_at", { ascending: false })
      .order("id"),
  );
  if (error) {
    console.error(`Error fetching ${what}:`, error);
    throw new Error(`Failed to fetch ${what}: ${error.message}`);
  }
  return data;
}

async function patch(table: string, id: string, updates: Row, what: string) {
  const { data, error } = await supabase
    .from(table)
    .update({ ...updates, updated_at: now() })
    .eq("id", id)
    .select()
    .single();
  if (error) {
    console.error(`Error updating ${what}:`, error);
    throw new Error(`Failed to update ${what}: ${error.message}`);
  }
  return data;
}

export async function fetchAllCourses() {
  const rows = await list("courses", "*, enrollments(count)", "courses");
  const courses = await withNames(rows, "instructor_id", "profiles", "profile_details");
  // display_order wins when the column exists, newest first otherwise
  if (courses[0]?.display_order !== undefined) {
    courses.sort((a, b) => {
      const byOrder =
        (a.display_order ?? Number.MAX_SAFE_INTEGER) - (b.display_order ?? Number.MAX_SAFE_INTEGER);
      return byOrder || +new Date(b.created_at) - +new Date(a.created_at);
    });
  }
  const instructors = await profilesById(courses.map((c) => c.instructor_id));
  return courses.map((c) => ({
    ...c,
    instructor_name: nameOf(c.profiles),
    instructor_email: instructors.get(c.instructor_id)?.email || "",
    enrollment_count: c.enrollments?.[0]?.count || 0,
  }));
}

export async function fetchAllInstructors() {
  const { data: courses, error: coursesError } = await allRows(
    supabase.from("courses").select("instructor_id, id, is_published").order("id"),
  );
  if (coursesError) {
    console.error("Error fetching instructors:", coursesError);
    throw new Error(`Failed to fetch instructors: ${coursesError.message}`);
  }

  const published = (courses ?? []).filter((c) => c.is_published);
  const instructorIds = [...new Set(published.map((c) => c.instructor_id))];
  if (!instructorIds.length) return [];

  const instructorCourses = (courses ?? []).filter((c) => instructorIds.includes(c.instructor_id));
  const [profiles, enrollmentsRes] = await Promise.all([
    profilesById(instructorIds),
    allRows(
      supabase
        .from("enrollments")
        .select("course_id, student_id")
        .in(
          "course_id",
          instructorCourses.map((c) => c.id),
        )
        .order("id"),
    ),
  ]);
  if (enrollmentsRes.error) console.error("Error fetching enrollments:", enrollmentsRes.error);
  const enrollments = enrollmentsRes.data ?? [];

  return instructorIds
    .map((id) => profiles.get(id))
    .filter(Boolean)
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
    .map((instructor) => {
      const mine = instructorCourses
        .filter((c) => c.instructor_id === instructor.id)
        .map((c) => c.id);
      const students = new Set(
        enrollments.filter((e) => mine.includes(e.course_id)).map((e) => e.student_id),
      );
      return { ...instructor, courses_count: mine.length, students_taught: students.size };
    });
}

export async function fetchAllStudents() {
  const [profilesRes, publishedRes] = await Promise.all([
    allRows(
      supabase
        .rpc("profile_details")
        .select("*, enrollments(count)")
        .neq("role", "admin")
        .order("created_at", { ascending: false })
        .order("id"),
    ),
    allRows(supabase.from("courses").select("instructor_id").eq("is_published", true).order("id")),
  ]);
  if (profilesRes.error) {
    console.error("Error fetching students:", profilesRes.error);
    throw new Error(`Failed to fetch students: ${profilesRes.error.message}`);
  }
  if (publishedRes.error) {
    console.error("Error fetching published courses:", publishedRes.error);
    throw new Error(`Failed to fetch students: ${publishedRes.error.message}`);
  }

  const instructorIds = new Set((publishedRes.data ?? []).map((c) => c.instructor_id));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((profilesRes.data || []) as any[])
    .filter((s) => !instructorIds.has(s.id))
    .map((s) => ({ ...s, enrollments_count: s.enrollments?.[0]?.count || 0 }));
}

export async function fetchAllSessions() {
  const sessions = await list("sessions", "*, courses(id, title, instructor_id)", "sessions");
  return sessions.map((s) => ({ ...s, course_title: s.courses?.title || "Unknown Course" }));
}

export const updateCourse = (id: string, updates: Row) => patch("courses", id, updates, "course");
export type ProfileEdit = {
  first_name: string;
  last_name: string;
  bio?: string | null;
  expertise?: string[] | null;
};

// rls only lets people edit their own profile, admins go through this
export async function updateProfile(id: string, edit: ProfileEdit) {
  const { error } = await supabase.rpc("admin_update_profile", {
    p_user: id,
    p_first_name: edit.first_name,
    p_last_name: edit.last_name,
    p_bio: edit.bio ?? null,
    p_expertise: edit.expertise ?? null,
  });
  if (error) throw new Error(`Failed to update profile: ${error.message}`);
}
export const updateSession = (id: string, updates: Row) =>
  patch("sessions", id, updates, "session");
export const updateEnrollmentStatus = (id: string, status: string) =>
  patch("enrollments", id, { status }, "enrollment");

export async function deleteCourse(courseId: string) {
  const { data: exists } = await supabase.from("courses").select("id").eq("id", courseId).single();
  if (!exists) throw new Error("Course not found or already deleted.");

  const { error } = await supabase.from("courses").delete().eq("id", courseId);
  if (error) throw new Error(`Failed to delete course: ${error.message}`);

  // rls can silently skip the delete, so check it actually went
  const { data: still } = await supabase
    .from("courses")
    .select("id")
    .eq("id", courseId)
    .maybeSingle();
  if (still) {
    throw new Error(
      "Delete was blocked by database permissions. Please check that your admin role has delete access to courses.",
    );
  }
  return true;
}

// their courses stay as they are, the database hides them while this is on
export async function setSuspended({ id, suspended }: { id: string; suspended: boolean }) {
  const { error } = await supabase.rpc("set_suspended", { p_user: id, p_suspended: suspended });
  if (error) throw new Error(`Failed to update suspension: ${error.message}`);
}

export async function deleteSession(sessionId: string) {
  const { error } = await supabase.from("sessions").delete().eq("id", sessionId);
  if (error) throw new Error(`Failed to delete session: ${error.message}`);
  return true;
}

export async function fetchCourseEnrollments() {
  const rows = await list("enrollments", "*, courses(id, title, instructor_id)", "enrollments");
  const people = await profilesById(rows.flatMap((e) => [e.student_id, e.courses?.instructor_id]));
  return rows.map((e) => {
    const p = people.get(e.student_id);
    return {
      id: e.id,
      course_id: e.course_id,
      student_id: e.student_id,
      status: e.status,
      created_at: e.created_at,
      course_title: e.courses?.title || "Unknown Course",
      instructor_name: nameOf(people.get(e.courses?.instructor_id)),
      student_name: nameOf(p),
      student_email: p?.email || "",
      age: p?.age,
      grade_level: p?.grade_level,
      neurodiversity_profile: p?.neurodiversity_profile || [],
      other_needs: p?.other_needs,
      interests: p?.interests || [],
    };
  });
}

export async function sendBulkEmailToStudents(email: Row) {
  try {
    return await callFunction("send-bulk-email", email);
  } catch (error) {
    console.error("Error sending bulk email:", error);
    throw error;
  }
}

export async function updateCourseOrder(orders: { id: string; display_order: number }[]) {
  const results = await Promise.all(
    orders.map(({ id, display_order }) =>
      supabase.from("courses").update({ display_order, updated_at: now() }).eq("id", id),
    ),
  );
  const failed = results.filter((r) => r.error);
  if (failed.length) {
    console.error(
      "Some course order updates failed:",
      failed.map((r) => r.error),
    );
    throw new Error(`Failed to update ${failed.length} course(s) order`);
  }
  return true;
}

const count = (table: string) => supabase.from(table).select("id", { count: "exact", head: true });

export async function fetchDashboardStats() {
  const [courses, teachers, profiles, enrollments, topics, care, questions, reviews] =
    await Promise.all([
      count("courses"),
      supabase.from("courses").select("instructor_id").eq("is_published", true),
      count("profiles"),
      count("enrollments"),
      count("topics"),
      count("care_resources"),
      count("questions"),
      count("care_reviews"),
    ]);
  const teacherCount = new Set((teachers.data ?? []).map((c) => c.instructor_id)).size;
  return {
    total_courses: courses.count || 0,
    total_instructors: teacherCount,
    total_students: Math.max((profiles.count || 0) - teacherCount, 0),
    total_enrollments: enrollments.count || 0,
    total_topics: topics.count || 0,
    total_care_resources: care.count || 0,
    total_questions: questions.count || 0,
    total_reviews: reviews.count || 0,
  };
}

async function recent(table: string, select: string, what: string) {
  const { data, error } = await supabase
    .from(table)
    .select(select)
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) console.error(`Error fetching recent ${what}:`, error);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data || []) as any[];
}

const clip = (text: string, n: number) => `${text.substring(0, n)}${text.length > n ? "..." : ""}`;

// the 20 newest things that happened anywhere on the site
export async function fetchRecentActivities() {
  const [courses, enrollments, sessions, users, questions, answers, reviews] = await Promise.all([
    recent("courses", "id, title, created_at, instructor_id", "courses"),
    recent("enrollments", "id, created_at, student_id, courses(title)", "enrollments"),
    recent("sessions", "id, title, created_at, courses(title, instructor_id)", "sessions"),
    list("profiles", "id, first_name, last_name, role, created_at", "users")
      .then((rows) => rows.slice(0, 10))
      .catch(() => []),
    recent(
      "questions",
      "id, title, created_at, is_anonymous, public_author_id, topics(name)",
      "questions",
    ),
    recent(
      "answers",
      "id, created_at, is_anonymous, public_author_id, questions(title)",
      "answers",
    ),
    recent(
      "care_reviews",
      "id, reviewer_name, rating, created_at, care_resources(name)",
      "reviews",
    ),
  ]);

  const people = await profilesById([
    ...courses.map((c) => c.instructor_id),
    ...enrollments.map((e) => e.student_id),
    ...sessions.map((s) => s.courses?.instructor_id),
    ...questions.map((q) => q.public_author_id),
    ...answers.map((a) => a.public_author_id),
  ]);
  const who = (id: string) => nameOf(people.get(id));

  const activities = [
    ...courses.map((c) => ({
      id: `course-${c.id}`,
      type: "course_created",
      description: `New course created: "${c.title}"`,
      user_name: who(c.instructor_id),
      timestamp: c.created_at,
    })),
    ...enrollments.map((e) => ({
      id: `enrollment-${e.id}`,
      type: "enrollment",
      description: `Student enrolled in "${e.courses?.title || "Unknown Course"}"`,
      user_name: who(e.student_id),
      timestamp: e.created_at,
    })),
    ...sessions.map((s) => ({
      id: `session-${s.id}`,
      type: "session_scheduled",
      description: `Session scheduled: "${s.title}" for ${s.courses?.title || "Unknown Course"}`,
      user_name: who(s.courses?.instructor_id),
      timestamp: s.created_at,
    })),
    ...users.map((u) => ({
      id: `user-${u.id}`,
      type: "user_registered",
      description: "Member registered",
      user_name: `${u.first_name} ${u.last_name}`.trim(),
      timestamp: u.created_at,
    })),
    ...questions.map((q) => ({
      id: `question-${q.id}`,
      type: "question_posted",
      description: `New question in ${q.topics?.name || "Unknown Topic"}: "${clip(q.title, 50)}"`,
      user_name: q.is_anonymous ? "Anonymous" : who(q.public_author_id),
      timestamp: q.created_at,
    })),
    ...answers.map((a) => ({
      id: `answer-${a.id}`,
      type: "answer_posted",
      description: `Answered question: "${clip(a.questions?.title || "Unknown Question", 40)}"`,
      user_name: a.is_anonymous ? "Anonymous" : who(a.public_author_id),
      timestamp: a.created_at,
    })),
    ...reviews.map((r) => ({
      id: `review-${r.id}`,
      type: "review_submitted",
      description: `Reviewed "${r.care_resources?.name || "Unknown Resource"}" ${"⭐".repeat(r.rating)}`,
      user_name: r.reviewer_name || "Anonymous",
      timestamp: r.created_at,
    })),
  ];
  return activities.sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp)).slice(0, 20);
}
