import { supabase } from "@/lib/supabase";
import { requireOwnCourse } from "@/services/shared";

const WITH_COURSE_AND_STUDENT =
  "*, courses!inner(id, title, instructor_id, course_type), profiles!student_id(id, full_name, avatar_url)";

// the function checks the enrollment and finds both email addresses. failures never block anything
async function sendEnrollmentEmail(
  courseId: string,
  studentId: string,
  event: "requested" | "enrolled" | "unenrolled",
) {
  try {
    const { error } = await supabase.functions.invoke("send-enrollment-email", {
      body: { courseId, studentId, event },
    });
    if (error) console.error("Enrollment email error:", error);
  } catch (error) {
    console.error("Enrollment email exception:", error);
  }
}

export async function enrollStudent(courseId: string, studentId: string | null) {
  if (!courseId) throw new Error("Course ID is required");
  if (!studentId) throw new Error("Student ID is required");

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, is_published, enrollment_limit, instructor_id, price")
    .eq("id", courseId)
    .single();
  if (courseError) throw new Error(`Course not found: ${courseError.message}`);
  if (!course.is_published)
    throw new Error("This course is not currently available for enrollment");
  if (course.instructor_id === studentId) {
    throw new Error("Instructors cannot enroll in their own courses");
  }

  // paid places wait for the instructor to confirm the money arrived
  const status = course.price > 0 ? "pending" : "active";
  const event = course.price > 0 ? "requested" : "enrolled";

  const { data: existing } = await supabase
    .from("enrollments")
    .select("id, status")
    .eq("course_id", courseId)
    .eq("student_id", studentId)
    .single();
  if (existing?.status === "active") throw new Error("You are already enrolled in this course");
  if (existing?.status === "pending") throw new Error("You have already asked for a place");
  if (existing?.status === "completed") throw new Error("You have already completed this course");

  // someone who dropped out gets their old enrollment back
  if (existing?.status === "dropped") {
    const { data, error } = await supabase
      .from("enrollments")
      .update({ status, progress: 0, enrolled_at: new Date().toISOString() })
      .eq("id", existing.id)
      .select(WITH_COURSE_AND_STUDENT)
      .single();
    if (error) throw new Error(`Failed to re-enroll in course: ${error.message}`);
    await sendEnrollmentEmail(courseId, studentId, event);
    return data;
  }

  if (course.enrollment_limit) {
    const { data: rows, error } = await supabase.rpc("enrollment_counts", {
      course_ids: [courseId],
    });
    if (error) console.error("Error checking enrollment count:", error);
    else if (Number(rows?.[0]?.active ?? 0) >= course.enrollment_limit) {
      throw new Error("This course is full. Please check back later for availability.");
    }
  }

  const { data, error } = await supabase
    .from("enrollments")
    .insert([
      {
        course_id: courseId,
        student_id: studentId,
        status,
        progress: 0,
        enrolled_at: new Date().toISOString(),
      },
    ])
    .select(WITH_COURSE_AND_STUDENT)
    .single();
  if (error) throw new Error(`Failed to enroll in course: ${error.message}`);
  await sendEnrollmentEmail(courseId, studentId, event);
  return data;
}

export async function getStudentEnrollments(studentId: string, status?: unknown) {
  if (!studentId) throw new Error("Student ID is required");

  let query = supabase
    .from("enrollments")
    .select(
      "*, courses!inner(id, title, description, category, course_type, instructor_id, is_published, profiles!instructor_id(id, full_name, avatar_url))",
    )
    .eq("student_id", studentId)
    .neq("status", "dropped")
    .order("enrolled_at", { ascending: false });
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch enrollments: ${error.message}`);
  return data || [];
}

export async function getCourseEnrollments(courseId: string, instructorId: string) {
  if (!courseId || !instructorId) throw new Error("Course ID and instructor ID are required");
  await requireOwnCourse(
    courseId,
    instructorId,
    "You can only view enrollments for your own courses",
  );

  const { data, error } = await supabase
    .from("enrollments")
    .select("*, profiles!student_id(id, full_name, first_name, last_name, avatar_url, bio)")
    .eq("course_id", courseId)
    .neq("status", "dropped")
    .order("enrolled_at", { ascending: false });
  if (error) throw new Error(`Failed to fetch enrollments: ${error.message}`);

  const { data: needs, error: needsError } = await supabase.rpc("student_needs", {
    course: courseId,
  });
  if (needsError) throw new Error(`Failed to fetch learning needs: ${needsError.message}`);
  const byId = new Map(
    (needs as { student_id: string; neurodiversity_profile: string[] | null }[]).map((n) => [
      n.student_id,
      n.neurodiversity_profile,
    ]),
  );
  return (data || []).map((e) => ({
    ...e,
    profiles: e.profiles && { ...e.profiles, neurodiversity_profile: byId.get(e.student_id) },
  }));
}

export async function withdrawStudent(courseId: string, studentId: string) {
  if (!courseId || !studentId) throw new Error("Course ID and student ID are required");

  const { data: enrollment, error: findError } = await supabase
    .from("enrollments")
    .select("id, status")
    .eq("course_id", courseId)
    .eq("student_id", studentId)
    .single();
  if (findError) throw new Error(`Enrollment not found: ${findError.message}`);
  if (enrollment.status === "dropped")
    throw new Error("You have already withdrawn from this course");

  const { error } = await supabase
    .from("enrollments")
    .update({ status: "dropped" })
    .eq("id", enrollment.id);
  if (error) throw new Error(`Failed to withdraw from course: ${error.message}`);

  await sendEnrollmentEmail(courseId, studentId, "unenrolled");
  return true;
}

export async function confirmPayment(courseId: string, studentId: string) {
  const { data, error } = await supabase
    .from("enrollments")
    .update({ status: "active" })
    .eq("course_id", courseId)
    .eq("student_id", studentId)
    .eq("status", "pending")
    .select("id");
  if (error) throw new Error(`Failed to confirm payment: ${error.message}`);
  if (!data?.length) throw new Error("This request is no longer waiting");
  await sendEnrollmentEmail(courseId, studentId, "enrolled");
}

type CourseCounts = { total: number; active: number; completed: number; withdrawn: number };

export async function getEnrollmentStats(instructorId: string) {
  if (!instructorId) throw new Error("Instructor ID is required");

  const { data, error } = await supabase
    .from("enrollments")
    .select(
      "id, status, progress, enrolled_at, completed_at, course_id, courses!inner(instructor_id, title)",
    )
    .eq("courses.instructor_id", instructorId);
  if (error) throw new Error(`Failed to fetch enrollment stats: ${error.message}`);

  const rows = data as unknown as {
    status: string;
    progress: number | null;
    enrolled_at: string;
    courses: { title: string };
  }[];
  const now = new Date();
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const count = (status: string) => rows.filter((e) => e.status === status).length;
  const active = rows.filter((e) => e.status === "active");

  const enrollmentsByCourse: Record<string, CourseCounts & Record<string, number>> = {};
  for (const e of rows) {
    const c = (enrollmentsByCourse[e.courses.title] ??= {
      total: 0,
      active: 0,
      completed: 0,
      withdrawn: 0,
    });
    c.total++;
    c[e.status] = (c[e.status] ?? 0) + 1;
  }

  return {
    totalEnrollments: rows.length,
    activeEnrollments: active.length,
    completedEnrollments: count("completed"),
    withdrawnEnrollments: count("withdrawn"),
    enrollmentsThisMonth: rows.filter((e) => new Date(e.enrolled_at) >= thisMonth).length,
    averageProgress: active.length
      ? Math.round(active.reduce((sum, e) => sum + (e.progress || 0), 0) / active.length)
      : 0,
    enrollmentsByCourse,
  };
}

export async function checkEnrollment(courseId: string, studentId: string) {
  if (!courseId || !studentId) throw new Error("Course ID and student ID are required");
  const { data } = await supabase
    .from("enrollments")
    .select("*")
    .eq("course_id", courseId)
    .eq("student_id", studentId)
    .neq("status", "dropped")
    .single();
  return data || null;
}
