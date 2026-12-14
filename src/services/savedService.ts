import type { Resource } from "@/components/ResourceCard";
import { supabase } from "@/lib/supabase";

// one or the other
export type SavedRef = { courseId?: string; resourceId?: string };

export type SavedResource = Resource & { milestone: string; lat?: number; lng?: number };

export type SavedItem = {
  course_id: string | null;
  resource_id: string | null;
  care_resources: SavedResource | null;
};

export async function getSavedItems(userId: string): Promise<SavedItem[]> {
  const { data, error } = await supabase
    .from("saved_items")
    .select("course_id, resource_id, care_resources(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as SavedItem[];
}

export async function saveItem(userId: string, { courseId, resourceId }: SavedRef) {
  const { error } = await supabase
    .from("saved_items")
    .insert({ user_id: userId, course_id: courseId, resource_id: resourceId });
  // 23505: already saved, say from another tab
  if (error && error.code !== "23505") throw error;
}

export async function unsaveItem(userId: string, { courseId, resourceId }: SavedRef) {
  const { error } = await supabase
    .from("saved_items")
    .delete()
    .eq("user_id", userId)
    .eq(courseId ? "course_id" : "resource_id", (courseId ?? resourceId)!);
  if (error) throw error;
}
