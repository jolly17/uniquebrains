// dev only: call makeAdmin("someone@example.com") from the browser console
import { supabase } from "@/lib/supabase";

export async function makeAdmin(email: string) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      console.error("❌ You must be logged in to use this utility");
      return;
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({ role: "admin" })
      .eq("email", email)
      .select()
      .single();
    if (error) {
      console.error("❌ Error making user admin:", error.message);
      return;
    }

    console.log("✅ Successfully made user admin:", data);
    console.log("🔄 Please refresh the page for changes to take effect");
    return data;
  } catch (err) {
    console.error("❌ Error:", err);
  }
}

if (import.meta.env.DEV) {
  (window as unknown as { makeAdmin: typeof makeAdmin }).makeAdmin = makeAdmin;
}
