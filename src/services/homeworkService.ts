import { supabase } from "@/lib/supabase";
import { removeCourseFile, uploadCourseFile } from "@/services/courseFileService";

export type SubmissionType = "text" | "file" | "checkmark";

export type Homework = {
  id: string;
  title: string;
  description: string;
  due_date: string | null;
  submission_type: SubmissionType;
  created_at: string;
};

export type Submission = {
  id: string;
  homework_id: string;
  student_id: string;
  content: string | null;
  file_url: string | null;
  feedback: string | null;
  status: string; // "graded" once the instructor has replied
  submitted_at: string;
};

export type NewHomework = Pick<Homework, "title" | "description" | "due_date" | "submission_type">;

export async function getHomework(courseId: string): Promise<Homework[]> {
  const { data, error } = await supabase
    .from("homework")
    .select("*")
    .eq("course_id", courseId)
    .order("due_date", { nullsFirst: false });
  if (error) throw new Error(`Failed to load homework: ${error.message}`);
  return data;
}

export async function createHomework(courseId: string, hw: NewHomework) {
  const { error } = await supabase
    .from("homework")
    .insert({ ...hw, course_id: courseId, is_published: true });
  if (error) throw new Error(`Failed to create homework: ${error.message}`);
}

export async function deleteHomework(id: string) {
  const { error } = await supabase.from("homework").delete().eq("id", id);
  if (error) throw new Error(`Failed to delete homework: ${error.message}`);
}

// RLS gives students their own rows and instructors everyone's
export async function getSubmissions(courseId: string): Promise<Submission[]> {
  const { data, error } = await supabase
    .from("submissions")
    .select("*, homework!inner(course_id)")
    .eq("homework.course_id", courseId)
    .order("submitted_at", { ascending: false });
  if (error) throw new Error(`Failed to load submissions: ${error.message}`);
  return data;
}

export async function submitHomework(
  courseId: string,
  homeworkId: string,
  studentId: string,
  work: { content?: string; file?: File },
) {
  const path = work.file
    ? await uploadCourseFile(`${courseId}/submissions/${studentId}`, work.file)
    : null;
  const { error } = await supabase.from("submissions").upsert(
    {
      homework_id: homeworkId,
      student_id: studentId,
      content: work.content?.trim() || null,
      file_url: path,
    },
    { onConflict: "homework_id,student_id" },
  );
  if (error) {
    if (path) await removeCourseFile(path);
    throw new Error(`Failed to submit homework: ${error.message}`);
  }
}

export async function saveFeedback(submissionId: string, feedback: string) {
  const { error } = await supabase
    .from("submissions")
    .update({ feedback: feedback.trim(), status: "graded", graded_at: new Date().toISOString() })
    .eq("id", submissionId);
  if (error) throw new Error(`Failed to save feedback: ${error.message}`);
}
