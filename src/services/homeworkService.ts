import { supabase } from "@/lib/supabase";
import { requireOwnCourse } from "@/services/shared";

type HomeworkInput = {
  title: string;
  description: string;
  due_date?: string | null;
  points?: number;
  submission_type?: string;
  is_published?: boolean;
  attachments?: unknown;
};

export async function createHomework(courseId: string, hw: HomeworkInput, instructorId: string) {
  if (!courseId || !instructorId) throw new Error("Course ID and instructor ID are required");

  await requireOwnCourse(
    courseId,
    instructorId,
    "You can only create homework for your own courses",
  );
  if (!hw.title || !hw.description) throw new Error("Title and description are required");

  const { data, error } = await supabase
    .from("homework")
    .insert([
      {
        course_id: courseId,
        title: hw.title.trim(),
        description: hw.description.trim(),
        due_date: hw.due_date ? new Date(hw.due_date).toISOString() : null,
        points: hw.points || 100,
        submission_type: hw.submission_type || "text",
        is_published: hw.is_published || false,
        attachments: hw.attachments || null,
      },
    ])
    .select()
    .single();
  if (error) throw new Error(`Failed to create homework: ${error.message}`);
  return data;
}
