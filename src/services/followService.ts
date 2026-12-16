import COURSE_CATEGORIES from "@/data/categories.json";
import { supabase } from "@/lib/supabase";

export type FollowKind = "topic" | "course_category" | "question";
export type FollowRef = { kind: FollowKind; target: string };
export type Follow = FollowRef & { label: string; link: string };

const ids = (rows: FollowRef[], kind: FollowKind) =>
  rows.filter((r) => r.kind === kind).map((r) => r.target);

export async function getFollows(userId: string): Promise<Follow[]> {
  const { data, error } = await supabase
    .from("follows")
    .select("kind, target")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as FollowRef[];

  const [topics, questions] = await Promise.all([
    ids(rows, "topic").length
      ? supabase.from("topics").select("id, name, slug").in("id", ids(rows, "topic"))
      : { data: [], error: null },
    ids(rows, "question").length
      ? supabase.from("questions").select("id, title, topics(slug)").in("id", ids(rows, "question"))
      : { data: [], error: null },
  ]);
  if (topics.error) throw topics.error;
  if (questions.error) throw questions.error;
  const topicById = new Map((topics.data ?? []).map((t) => [t.id, t]));
  const questionById = new Map(
    (
      (questions.data ?? []) as unknown as {
        id: string;
        title: string;
        topics: { slug: string } | null;
      }[]
    ).map((q) => [q.id, q]),
  );

  // rows whose target was deleted are skipped, they can't be opened anyway
  return rows.flatMap((r): Follow[] => {
    if (r.kind === "topic") {
      const t = topicById.get(r.target);
      return t ? [{ ...r, label: t.name, link: `/community/${t.slug}` }] : [];
    }
    if (r.kind === "question") {
      const q = questionById.get(r.target);
      return q
        ? [{ ...r, label: q.title, link: `/community/${q.topics?.slug ?? ""}/question/${q.id}` }]
        : [];
    }
    const c = COURSE_CATEGORIES.find((c) => c.value === r.target);
    return c ? [{ ...r, label: `${c.label} ${c.icon}`, link: `/courses?category=${c.value}` }] : [];
  });
}

export async function addFollow(userId: string, { kind, target }: FollowRef) {
  const { error } = await supabase.from("follows").insert({ user_id: userId, kind, target });
  // 23505: already following, say from another tab
  if (error && error.code !== "23505") throw error;
}

export async function removeFollow(userId: string, { kind, target }: FollowRef) {
  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("user_id", userId)
    .eq("kind", kind)
    .eq("target", target);
  if (error) throw error;
}
