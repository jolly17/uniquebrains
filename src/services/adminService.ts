import { supabase } from "@/lib/supabase";
import { callFunction } from "@/services/shared";

type Row = Record<string, unknown>;
type NameParts = { first_name: string; last_name: string } | null | undefined;
const nameOf = (p: NameParts, fallback = "Unknown") =>
  p ? `${p.first_name} ${p.last_name}`.trim() : fallback;
const now = () => new Date().toISOString();

async function list(table: string, select: string, what: string, filter?: [string, string]) {
  // private columns only come through the rpc
  let query =
    table === "profiles"
      ? supabase.rpc("profile_details").select(select)
      : supabase.from(table).select(select);
  if (filter) query = query.eq(...filter);
  const { data, error } = await query.order(table === "sessions" ? "session_date" : "created_at", {
    ascending: false,
  });
  if (error) {
    console.error(`Error fetching ${what}:`, error);
    throw new Error(`Failed to fetch ${what}: ${error.message}`);
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data || []) as any[];
}

async function patch(table: string, id: string, updates: Row, what: string) {
  const { data, error } = await supabase
    .from(table)
    .update({ ...updates, updated_at: now() })
    .eq("id", id)
    .select(table === "profiles" ? "id" : "*")
    .single();
  if (error) {
    console.error(`Error updating ${what}:`, error);
    throw new Error(`Failed to update ${what}: ${error.message}`);
  }
  return data;
}

async function profilesById(ids: string[]) {
  const { data, error } = await supabase.rpc("profile_details", { ids: [...new Set(ids)] });
  if (error) throw new Error(`Failed to fetch profiles: ${error.message}`);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new Map((data as any[]).map((p) => [p.id, p]));
}

export async function fetchAllCourses() {
  const courses = await list(
    "courses",
    "*, profiles!instructor_id(id, first_name, last_name), enrollments(count)",
    "courses",
  );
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
  const { data: courses, error: coursesError } = await supabase
    .from("courses")
    .select("instructor_id, id, is_published");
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
    supabase
      .from("enrollments")
      .select("course_id, student_id")
      .in(
        "course_id",
        instructorCourses.map((c) => c.id),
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
    supabase
      .rpc("profile_details")
      .select("*, enrollments(count)")
      .neq("role", "admin")
      .order("created_at", { ascending: false }),
    supabase.from("courses").select("instructor_id").eq("is_published", true),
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
export const updateInstructor = (id: string, updates: Row) =>
  patch("profiles", id, updates, "instructor");
export const updateStudent = (id: string, updates: Row) =>
  patch("profiles", id, updates, "student");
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

export async function suspendInstructor(instructorId: string) {
  const { error: coursesError } = await supabase
    .from("courses")
    .update({ is_published: false, status: "suspended" })
    .eq("instructor_id", instructorId);
  if (coursesError) throw new Error(`Failed to unpublish courses: ${coursesError.message}`);

  const { error } = await supabase
    .from("profiles")
    .update({ is_suspended: true, updated_at: now() })
    .eq("id", instructorId);
  if (error) throw new Error(`Failed to suspend instructor: ${error.message}`);
  return true;
}

export async function deleteSession(sessionId: string) {
  const { error } = await supabase.from("sessions").delete().eq("id", sessionId);
  if (error) throw new Error(`Failed to delete session: ${error.message}`);
  return true;
}

export async function fetchCourseEnrollments() {
  const rows = await list(
    "enrollments",
    "*, courses(id, title, profiles!instructor_id(first_name, last_name))",
    "enrollments",
  );
  const students = await profilesById(rows.map((e) => e.student_id));
  return rows.map((e) => {
    const p = students.get(e.student_id);
    return {
      id: e.id,
      course_id: e.course_id,
      student_id: e.student_id,
      status: e.status,
      created_at: e.created_at,
      course_title: e.courses?.title || "Unknown Course",
      instructor_name: nameOf(e.courses?.profiles),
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

const count = (table: string, role?: string) => {
  const query = supabase.from(table).select("id", { count: "exact", head: true });
  return role ? query.eq("role", role) : query;
};

export async function fetchDashboardStats() {
  const [courses, instructors, students, enrollments, topics, care, questions, reviews] =
    await Promise.all([
      count("courses"),
      count("profiles", "instructor"),
      count("profiles", "student"),
      count("enrollments"),
      count("topics"),
      count("care_resources"),
      count("questions"),
      count("care_reviews"),
    ]);
  return {
    total_courses: courses.count || 0,
    total_instructors: instructors.count || 0,
    total_students: students.count || 0,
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
    recent(
      "courses",
      "id, title, created_at, profiles!instructor_id(first_name, last_name)",
      "courses",
    ),
    recent(
      "enrollments",
      "id, created_at, profiles!student_id(first_name, last_name), courses(title)",
      "enrollments",
    ),
    recent(
      "sessions",
      "id, title, created_at, courses(title, profiles!instructor_id(first_name, last_name))",
      "sessions",
    ),
    recent("profiles", "id, first_name, last_name, role, created_at", "users"),
    recent(
      "questions",
      "id, title, created_at, is_anonymous, profiles!public_author_id(first_name, last_name), topics(name)",
      "questions",
    ),
    recent(
      "answers",
      "id, created_at, is_anonymous, profiles!public_author_id(first_name, last_name), questions(title)",
      "answers",
    ),
    recent(
      "care_reviews",
      "id, reviewer_name, rating, created_at, care_resources(name)",
      "reviews",
    ),
  ]);

  const activities = [
    ...courses.map((c) => ({
      id: `course-${c.id}`,
      type: "course_created",
      description: `New course created: "${c.title}"`,
      user_name: nameOf(c.profiles),
      timestamp: c.created_at,
    })),
    ...enrollments.map((e) => ({
      id: `enrollment-${e.id}`,
      type: "enrollment",
      description: `Student enrolled in "${e.courses?.title || "Unknown Course"}"`,
      user_name: nameOf(e.profiles),
      timestamp: e.created_at,
    })),
    ...sessions.map((s) => ({
      id: `session-${s.id}`,
      type: "session_scheduled",
      description: `Session scheduled: "${s.title}" for ${s.courses?.title || "Unknown Course"}`,
      user_name: nameOf(s.courses?.profiles),
      timestamp: s.created_at,
    })),
    ...users.map((u) => ({
      id: `user-${u.id}`,
      type: "user_registered",
      description: `${u.role === "instructor" ? "Instructor" : u.role === "student" ? "Student" : "User"} registered`,
      user_name: `${u.first_name} ${u.last_name}`.trim(),
      timestamp: u.created_at,
    })),
    ...questions.map((q) => ({
      id: `question-${q.id}`,
      type: "question_posted",
      description: `New question in ${q.topics?.name || "Unknown Topic"}: "${clip(q.title, 50)}"`,
      user_name: q.is_anonymous ? "Anonymous" : nameOf(q.profiles),
      timestamp: q.created_at,
    })),
    ...answers.map((a) => ({
      id: `answer-${a.id}`,
      type: "answer_posted",
      description: `Answered question: "${clip(a.questions?.title || "Unknown Question", 40)}"`,
      user_name: a.is_anonymous ? "Anonymous" : nameOf(a.profiles),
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
