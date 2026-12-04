// dev only: console helpers for poking at profile roles
import { supabase } from "@/lib/supabase";

export async function checkAndFixProfile(userId: string, correctRole = "parent") {
  try {
    console.log("🔍 Checking profile for user:", userId);
    const { data: profile, error: fetchError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();
    if (fetchError) {
      console.error("❌ Error fetching profile:", fetchError);
      return { success: false, error: fetchError };
    }
    console.log("📋 Current profile:", profile);

    if (profile.role === correctRole) {
      console.log("✅ Role is already correct");
      return { success: true, updated: false, role: profile.role };
    }

    console.log(`🔧 Fixing role from '${profile.role}' to '${correctRole}'`);
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ role: correctRole })
      .eq("id", userId);
    if (updateError) {
      console.error("❌ Error updating role:", updateError);
      return { success: false, error: updateError };
    }
    console.log("✅ Role updated successfully!");
    return { success: true, updated: true, oldRole: profile.role, newRole: correctRole };
  } catch (error) {
    console.error("❌ Unexpected error:", error);
    return { success: false, error };
  }
}

export async function listAllProfiles() {
  try {
    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("id, email, first_name, last_name, role, created_at")
      .order("created_at", { ascending: false });
    if (error) {
      console.error("❌ Error fetching profiles:", error);
      return;
    }
    console.log("📋 All profiles:");
    console.table(profiles);
    return profiles;
  } catch (error) {
    console.error("❌ Unexpected error:", error);
  }
}

Object.assign(window, { checkAndFixProfile, listAllProfiles });
