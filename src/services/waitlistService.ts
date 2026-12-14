import { supabase } from "@/lib/supabase";

export async function isWaiting(courseId: string, userId: string) {
  const { data, error } = await supabase
    .from("course_waitlist")
    .select("id")
    .eq("course_id", courseId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function setWaiting(courseId: string, userId: string, waiting: boolean) {
  const table = supabase.from("course_waitlist");
  const { error } = waiting
    ? await table.insert({ course_id: courseId, user_id: userId })
    : await table.delete().eq("course_id", courseId).eq("user_id", userId);
  if (error) throw error;
}
