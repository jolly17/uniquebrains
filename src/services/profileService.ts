import { supabase } from "@/lib/supabase";

export async function getProfileById(profileId: string) {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", profileId).single();
  if (error) throw error;
  return data;
}
