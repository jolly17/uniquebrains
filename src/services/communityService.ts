import { supabase } from "@/lib/supabase";
import { callFunction } from "@/services/shared";

type Row = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CREATOR = "profiles:created_by (id, first_name, last_name)";
const AUTHOR = "profiles:author_id (id, first_name, last_name, avatar_url)";
const TOPIC = "topics (id, name, slug)";

// topics

export async function getAllTopics() {
  const { data, error } = await supabase
    .from("topics")
    .select(`*, ${CREATOR}, questions:questions(count)`)
    .order("is_featured", { ascending: false })
    .order("question_count", { ascending: false });
  if (error) throw error;
  return data.map((t) => ({ ...t, question_count: t.questions?.[0]?.count || 0 }));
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
    .select(`*, ${AUTHOR}, ${TOPIC}, answers:answers(count)`, { count: "exact" });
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
  const rows = data.map((q) => ({ ...q, answer_count: q.answers?.[0]?.count || 0 }));
  return { rows, total: count ?? 0 };
}

export async function getQuestionById(questionId: string) {
  const { data, error } = await supabase
    .from("questions")
    .select(`*, ${AUTHOR}, ${TOPIC}`)
    .eq("id", questionId)
    .single();
  if (error) throw error;
  return data;
}

export async function countQuestionView(questionId: string) {
  const { data } = await supabase
    .from("questions")
    .select("view_count")
    .eq("id", questionId)
    .single();
  await supabase
    .from("questions")
    .update({ view_count: (data?.view_count || 0) + 1 })
    .eq("id", questionId);
  return true;
}

export async function uploadQuestionImage(userId: string, file: File) {
  const path = `community/${userId}-${Date.now()}.${file.name.split(".").pop()}`;
  const { error } = await supabase.storage.from("course-materials").upload(path, file);
  if (error) throw new Error("Failed to upload image");
  return supabase.storage.from("course-materials").getPublicUrl(path).data.publicUrl;
}

export async function createQuestion(question: Row & { topic_id: string }) {
  const { data, error } = await supabase.from("questions").insert([question]).select().single();
  if (error) throw error;
  const { error: countError } = await supabase.rpc("increment", {
    table_name: "topics",
    row_id: question.topic_id,
    column_name: "question_count",
  });
  if (countError) {
    console.error("Question created, but topic count could not be updated:", countError);
  }
  return data;
}

export async function updateQuestion(questionId: string, updates: Row) {
  const { data, error } = await supabase
    .from("questions")
    .update(updates)
    .eq("id", questionId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteQuestion(questionId: string) {
  const { data: question } = await supabase
    .from("questions")
    .select("topic_id")
    .eq("id", questionId)
    .single();
  const { error } = await supabase.from("questions").delete().eq("id", questionId);
  if (error) throw error;

  if (question?.topic_id) {
    const { data: topic } = await supabase
      .from("topics")
      .select("question_count")
      .eq("id", question.topic_id)
      .single();
    await supabase
      .from("topics")
      .update({ question_count: Math.max(0, (topic?.question_count || 0) - 1) })
      .eq("id", question.topic_id);
  }
}

// answers

export async function getAnswersByQuestion(questionId: string) {
  const { data, error } = await supabase
    .from("answers")
    .select(`*, ${AUTHOR}`)
    .eq("question_id", questionId)
    .order("is_best_answer", { ascending: false })
    .order("vote_count", { ascending: false });
  if (error) throw error;
  return data;
}

type AnswerInput = Row & {
  question_id: string;
  author_id: string;
  content: string;
  // set when replying to another answer, needs the answer_replies migration
  parent_id?: string;
};

export async function createAnswer(answer: AnswerInput) {
  const { data, error } = await supabase.from("answers").insert([answer]).select().single();
  if (error) throw error;

  const { data: question } = await supabase
    .from("questions")
    .select("answer_count")
    .eq("id", answer.question_id)
    .single();
  await supabase
    .from("questions")
    .update({ answer_count: (question?.answer_count || 0) + 1, is_answered: true })
    .eq("id", answer.question_id);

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
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAnswer(answerId: string) {
  const { error } = await supabase.from("answers").delete().eq("id", answerId);
  if (error) throw error;
}

export async function markBestAnswer(questionId: string, answerId: string) {
  await supabase.from("answers").update({ is_best_answer: false }).eq("question_id", questionId);
  const { data, error } = await supabase
    .from("answers")
    .update({ is_best_answer: true })
    .eq("id", answerId)
    .select()
    .single();
  if (error) throw error;
  await supabase.from("questions").update({ best_answer_id: answerId }).eq("id", questionId);
  return data;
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
