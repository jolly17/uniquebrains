import { supabase } from "@/lib/supabase";

export type Topic = {
  id: string;
  name: string;
  slug: string;
  description: string;
  cover_image_url: string | null;
  is_featured: boolean;
};

export async function fetchAdminTopics() {
  const { data, error } = await supabase
    .from("topics")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []) as Topic[];
}

export async function updateTopic(id: string, patch: Partial<Topic>) {
  const { error } = await supabase.from("topics").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteTopic(id: string) {
  const { error } = await supabase.from("topics").delete().eq("id", id);
  if (error) throw error;
}
