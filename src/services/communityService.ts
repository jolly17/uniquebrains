import { supabase } from "@/lib/supabase";
import { imageSchema } from "@/schema/community";
import { callFunction } from "@/services/shared";

type Row = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IDENTITY =
  "is_verified_professional, community_handle, avatar_key, identity_mode, public_name, public_photo_url";
const CREATOR = "profiles:created_by (id, first_name, last_name)";
const AUTHOR = `profiles:public_author_id (id, first_name, last_name, avatar_url, ${IDENTITY})`;
// spelled out because author_id is private, so select * is refused.
// typed as "*" so supabase-js keeps the rows loose like before
const PRO_AUTHOR =
  `profiles:public_author_id (id, first_name, last_name, avatar_url, professional_title, ${IDENTITY})`;
const QUESTION =
  "id, topic_id, public_author_id, title, image_url, answer_count, vote_count, view_count, is_answered, best_answer_id, created_at, updated_at, is_anonymous, is_imported" as "*";
const ANSWER =
  "id, question_id, public_author_id, content, image_url, vote_count, is_best_answer, created_at, updated_at, parent_id, is_anonymous" as "*";
const TOPIC = "topics (id, name, slug)";
const IMAGES = "community-images";

// topics

export async function getAllTopics() {
  const { data, error } = await supabase
    .from("topics")
    // count embeds need the whole table, which is no longer readable
    .select(`*, ${CREATOR}, questions:questions(id)`)
    .order("is_featured", { ascending: false });
  if (error) throw error;
  // busiest first within featured and not
  return data
    .map((t) => ({ ...t, question_count: t.questions?.length || 0 }))
    .sort((a, b) => b.is_featured - a.is_featured || b.question_count - a.question_count);
}

export async function getTopicBySlug(slug: string) {
  const { data, error } = await supabase
    .from("topics")
    .select(`*, ${CREATOR}`)
    .eq("slug", slug)
    .single();
  if (error) throw error;
  return data;
}

export async function createTopic(topic: Row & { created_by: string }) {
  if (!topic.created_by) throw new Error("User ID is required to create a topic");
  if (!UUID.test(topic.created_by)) throw new Error(`Invalid user ID format: ${topic.created_by}`);

  const { data, error } = await supabase.from("topics").insert([topic]).select().single();
  if (error) {
    console.error("Error fetching topic:", error);
    throw error;
  }
  return data;
}

// photos

// small webp, redrawing also drops location data
async function compress(file: File) {
  const { default: imageCompression } = await import("browser-image-compression");
  // safari can't write webp, so it keeps the original type
  const webp = document.createElement("canvas").toDataURL("image/webp").includes("image/webp");
  return imageCompression(file, {
    maxSizeMB: 0.3,
    maxWidthOrHeight: 1600,
    initialQuality: 0.8,
    fileType: webp ? "image/webp" : file.type,
    // the worker would load its script from a cdn
    useWebWorker: false,
  });
}

export async function uploadImage(file: File) {
  const check = imageSchema.safeParse(file);
  if (!check.success) throw new Error(check.error.issues[0].message);

  // gifs are left alone or they stop moving
  const body = file.type === "image/gif" ? file : await compress(file);
  // random name, the link is public and the post may be anonymous
  const path = `${crypto.randomUUID()}.${body.type.split("/")[1]}`;
  const { error } = await supabase.storage.from(IMAGES).upload(path, body);
  if (error) throw new Error("Failed to upload photo");
  return supabase.storage.from(IMAGES).getPublicUrl(path).data.publicUrl;
}

// only logs, a leftover file shouldn't fail whatever we were doing
export async function removeImage(url: string) {
  const path = url.split(`/${IMAGES}/`)[1];
  if (!path) return;
  const { error } = await supabase.storage.from(IMAGES).remove([path]);
  if (error) console.error("Failed to remove photo:", error);
}

// uploads first, and takes the file back if saving the post fails
export async function withImage<T>(
  file: File | null | undefined,
  save: (imageUrl: string | null) => Promise<T>,
) {
  const url = file ? await uploadImage(file) : null;
  try {
    return await save(url);
  } catch (err) {
    if (url) await removeImage(url);
    throw err;
  }
}

// questions

export type QuestionSort = "recent" | "popular" | "replies" | "unanswered";

type QuestionListParams = {
  topicId?: string;
  search?: string;
  sort?: QuestionSort;
  page?: number;
  pageSize?: number;
};

// one page of questions, for a topic or across all of them
export async function listQuestions({
  topicId,
  search = "",
  sort = "recent",
  page = 1,
  pageSize = 12,
}: QuestionListParams) {
  let query = supabase
    .from("questions")
    .select(`${QUESTION}, ${AUTHOR}, ${TOPIC}`, { count: "exact" });
  if (topicId) query = query.eq("topic_id", topicId);
  // commas and parens would break the filter, % and _ are wildcards
  const term = search.replace(/[%_,()]/g, " ").trim();
  if (term) query = query.ilike("title", `%${term}%`);

  if (sort === "popular") query = query.order("vote_count", { ascending: false });
  else if (sort === "replies") query = query.order("answer_count", { ascending: false });
  else if (sort === "unanswered") query = query.eq("is_answered", false);
  query = query.order("created_at", { ascending: false });

  const from = (page - 1) * pageSize;
  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;
  return { rows: data, total: count ?? 0 };
}

export async function getQuestionById(questionId: string) {
  const { data, error } = await supabase
    .from("questions")
    .select(`${QUESTION}, ${AUTHOR}, ${TOPIC}`)
    .eq("id", questionId)
    .single();
  if (error) throw error;
  return data;
}

export async function countQuestionView(questionId: string) {
  const { error } = await supabase.rpc("count_question_view", { question: questionId });
  if (error) console.error("Failed to count view:", error);
  return true;
}

export async function createQuestion(question: Row & { topic_id: string }) {
  const { data, error } = await supabase
    .from("questions")
    .insert([question])
    .select(QUESTION)
    .single();
  if (error) throw error;
  return data;
}

export async function updateQuestion(questionId: string, updates: Row) {
  const { data, error } = await supabase
    .from("questions")
    .update(updates)
    .eq("id", questionId)
    .select(QUESTION)
    .single();
  if (error) throw error;
  return data;
}

// replies cascade, their photos are picked up by the hourly cleanup
export async function deleteQuestion(questionId: string) {
  const { data, error } = await supabase
    .from("questions")
    .delete()
    .eq("id", questionId)
    .select("image_url");
  if (error) throw error;
  const url = data?.[0]?.image_url;
  if (url) await removeImage(url);
}

// admins only, the question stays
export async function removeQuestionImage(questionId: string, url: string) {
  const { error } = await supabase.rpc("remove_question_image", { question: questionId });
  if (error) throw error;
  await removeImage(url);
}

// answers

export async function getAnswersByQuestion(questionId: string) {
  const { data, error } = await supabase
    .from("answers")
    .select(`${ANSWER}, ${PRO_AUTHOR}`)
    .eq("question_id", questionId)
    .order("is_best_answer", { ascending: false })
    .order("vote_count", { ascending: false });
  if (error) throw error;
  return data;
}

export type AnswerInput = Row & {
  question_id: string;
  author_id: string;
  content: string;
  image_url?: string | null;
  // set when replying to another answer, needs the answer_replies migration
  parent_id?: string;
};

export async function createAnswer(answer: AnswerInput) {
  const { data, error } = await supabase.from("answers").insert([answer]).select(ANSWER).single();
  if (error) throw error;

  // the function works out whether the asker gets an email
  callFunction("send-answer-notification-email", { answerId: data.id }).catch((err) =>
    console.error("Failed to send answer notification email:", err),
  );
  return data;
}

export async function updateAnswer(answerId: string, updates: Row) {
  const { data, error } = await supabase
    .from("answers")
    .update(updates)
    .eq("id", answerId)
    .select(ANSWER)
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAnswer(answerId: string) {
  const { data, error } = await supabase
    .from("answers")
    .delete()
    .eq("id", answerId)
    .select("image_url");
  if (error) throw error;
  const url = data?.[0]?.image_url;
  if (url) await removeImage(url);
}

// admins only, the text stays
export async function removeAnswerImage(answerId: string, url: string) {
  const { error } = await supabase.rpc("remove_answer_image", { answer: answerId });
  if (error) throw error;
  await removeImage(url);
}

// a db trigger moves the badge on the answers
export async function markBestAnswer(questionId: string, answerId: string) {
  const { error } = await supabase
    .from("questions")
    .update({ best_answer_id: answerId })
    .eq("id", questionId)
    .select("id")
    .single();
  if (error) throw error;
}

// ids of your own anonymous posts, their author is hidden everywhere else
export async function getMyAnonymousPosts() {
  const { data, error } = await supabase.rpc("my_anonymous_posts");
  if (error) throw error;
  return data as string[];
}

// votes: same button again removes the vote, the other button flips it

async function vote(target: "question_id" | "answer_id", id: string, voteType: string) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Must be logged in to vote");

  const { data: existing } = await supabase
    .from("votes")
    .select("*")
    .eq("user_id", user.id)
    .eq(target, id)
    .maybeSingle();

  if (existing?.vote_type === voteType) {
    const { error } = await supabase.from("votes").delete().eq("id", existing.id);
    if (error) throw error;
    return null;
  }

  const { data, error } = existing
    ? await supabase
        .from("votes")
        .update({ vote_type: voteType })
        .eq("id", existing.id)
        .select()
        .single()
    : await supabase
        .from("votes")
        .insert([{ user_id: user.id, [target]: id, vote_type: voteType }])
        .select()
        .single();
  if (error) throw error;
  return data;
}

export const voteQuestion = (questionId: string, voteType: string) =>
  vote("question_id", questionId, voteType);
export const voteAnswer = (answerId: string, voteType: string) =>
  vote("answer_id", answerId, voteType);
