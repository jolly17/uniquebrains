import { supabase } from "@/lib/supabase";
import { SHOWN_NAME } from "@/services/shared";
import type { Profile } from "@/types/profile";

// all anyone can read about someone else
export const PUBLIC_PROFILE = `id, ${SHOWN_NAME}, full_name:shown_full_name, role, bio, expertise, professional_title, is_verified_professional, community_handle, avatar_key, identity_mode, public_name, public_photo_url`;

export async function getProfileById(profileId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select(PUBLIC_PROFILE)
    .eq("id", profileId)
    .single();
  if (error) throw error;
  return data;
}

// the whole row, only works for yourself
export const getOwnProfile = (userId: string) =>
  supabase.rpc("profile_details", { ids: [userId] }).single<Profile>();

export async function getPublishedInstructorIds(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const { data, error } = await supabase
    .from("courses")
    .select("instructor_id")
    .eq("is_published", true)
    .in("instructor_id", ids);
  if (error) return new Set();
  return new Set((data ?? []).map((r) => r.instructor_id as string));
}
