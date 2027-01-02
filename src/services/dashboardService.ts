import { supabase } from "@/lib/supabase";

// reads used only by the member dashboard (/dashboard)

export async function getCourseReviewsBy(userId: string) {
  const { data, error } = await supabase
    .from("reviews")
    .select("id, rating, comment, created_at, courses:course_id (id, title)")
    .eq("student_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// through an rpc since care_reviews.user_id is private
export async function getCareReviewsBy() {
  const { data, error } = await supabase
    .rpc("my_care_reviews")
    .select(
      "id, rating, review_text, is_approved, created_at, care_resources:resource_id (id, name, milestone)",
    )
    .order("created_at", { ascending: false });
  if (error) throw error;
  // the untyped client can't tell the rpc returns a list
  return (data ?? []) as Extract<typeof data, unknown[]>;
}

export async function getCareReviewsFor(resourceIds: string[]) {
  if (!resourceIds.length) return [];
  const { data, error } = await supabase
    .from("care_reviews")
    .select(
      "id, rating, review_text, reviewer_name, reply, created_at, care_resources:resource_id (id, name, milestone)",
    )
    .in("resource_id", resourceIds)
    .eq("is_approved", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// anonymous posts have no public_author_id, so they don't count here
export async function getCommunityCounts(userId: string) {
  const count = async (table: "questions" | "answers", best = false) => {
    let q = supabase
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("public_author_id", userId);
    if (best) q = q.eq("is_best_answer", true);
    const { count: n, error } = await q;
    if (error) throw error;
    return n ?? 0;
  };
  const [questions, answers, best] = await Promise.all([
    count("questions"),
    count("answers"),
    count("answers", true),
  ]);
  return { questions, answers, best };
}

export async function getMyQuestions(userId: string, limit = 50) {
  const { data, error } = await supabase
    .from("questions")
    .select("id, title, answer_count, created_at, topics (slug)")
    .eq("public_author_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function getMyAnswers(userId: string, limit = 50) {
  const { data, error } = await supabase
    .from("answers")
    .select(
      "id, content, created_at, question_id, questions:question_id (id, title, topics (slug))",
    )
    .eq("public_author_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}
