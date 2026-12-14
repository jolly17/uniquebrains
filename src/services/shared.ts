import { supabase } from "@/lib/supabase";

export function isValidUrl(url: string) {
  try {
    return ["http:", "https:"].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}

// paid courses keep the link here, only the teacher and students get it back
export const WITH_LINK = "course_links(meeting_link)";

export function meetingLink(course: { meeting_link?: unknown; course_links?: unknown }) {
  const hidden = course.course_links as { meeting_link?: string } | null | undefined;
  return (course.meeting_link as string | null) || hidden?.meeting_link || null;
}

// instructor of the course, or a directly enrolled student
export async function checkCourseAccess(courseId: string, userId: string) {
  try {
    const [{ data: course, error }, { data: enrollment }] = await Promise.all([
      supabase.from("courses").select("instructor_id").eq("id", courseId).single(),
      supabase
        .from("enrollments")
        .select("id")
        .eq("course_id", courseId)
        .eq("student_id", userId)
        .in("status", ["active", "completed"])
        .maybeSingle(),
    ]);
    if (error) return false;
    return course.instructor_id === userId || !!enrollment;
  } catch (error) {
    console.error("Error checking course access:", error);
    return false;
  }
}

// loads the course and throws unless instructorId owns it
export async function requireOwnCourse(
  courseId: string,
  instructorId: string,
  unauthorized: string,
  select = "instructor_id, title",
) {
  const { data: course, error } = await supabase
    .from("courses")
    .select(select)
    .eq("id", courseId)
    .single<{ instructor_id: string } & Record<string, unknown>>();
  if (error) throw new Error(`Course not found: ${error.message}`);
  if (course.instructor_id !== instructorId) throw new Error(`Unauthorized: ${unauthorized}`);
  return course;
}

// posts to one of our edge functions (they all send email) as the signed in user
export async function callFunction(name: string, body: unknown) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session?.access_token || import.meta.env.VITE_SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Email function error: ${JSON.stringify(await res.json())}`);
  return res.json().catch(() => null);
}
