import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";
import {
  countQuestionView,
  createAnswer,
  createQuestion,
  deleteAnswer,
  deleteQuestion,
  getAllTopics,
  getAnswersByQuestion,
  getQuestionById,
  getTopicBySlug,
  listQuestions,
  markBestAnswer,
  updateAnswer,
  updateQuestion,
  voteAnswer,
  voteQuestion,
  type QuestionSort,
} from "@/services/communityService";

const KEY = "community";

export const useTopics = () => useQuery({ queryKey: [KEY, "topics"], queryFn: getAllTopics });

export const useTopic = (slug: string) =>
  useQuery({ queryKey: [KEY, "topic", slug], queryFn: () => getTopicBySlug(slug) });

type ListParams = { topicId?: string; search?: string; sort?: QuestionSort; page?: number };

export const useQuestions = (params: ListParams, enabled = true) =>
  useQuery({
    queryKey: [KEY, "questions", params],
    queryFn: () => listQuestions(params),
    enabled,
    placeholderData: (prev) => prev,
  });

export const useQuestion = (id: string) =>
  useQuery({ queryKey: [KEY, "question", id], queryFn: () => getQuestionById(id) });

export const useAnswers = (questionId: string) =>
  useQuery({
    queryKey: [KEY, "answers", questionId],
    queryFn: () => getAnswersByQuestion(questionId),
  });

// bumps the view count once per visit, not on every refetch
export const useCountView = (id: string) =>
  useQuery({
    queryKey: [KEY, "view", id],
    queryFn: () => countQuestionView(id),
    staleTime: Infinity,
    gcTime: Infinity,
  });

// every write refreshes the lot, the lists are small
function useWrite<T, R>(fn: (input: T) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEY] }),
  });
}

type NewQuestion = {
  topic_id: string;
  author_id: string;
  title: string;
  is_anonymous: boolean;
  imageFile?: File | null;
};

export const useCreateQuestion = () =>
  useWrite(async ({ imageFile, ...question }: NewQuestion) => {
    let image_url = null;
    if (imageFile) {
      const path = `community/${question.author_id}-${Date.now()}.${imageFile.name.split(".").pop()}`;
      const { error } = await supabase.storage.from("course-materials").upload(path, imageFile);
      if (error) throw new Error("Failed to upload image");
      image_url = supabase.storage.from("course-materials").getPublicUrl(path).data.publicUrl;
    }
    return createQuestion({ ...question, image_url });
  });

export const useUpdateQuestion = () =>
  useWrite(({ id, title }: { id: string; title: string }) => updateQuestion(id, { title }));

export const useDeleteQuestion = () => useWrite(deleteQuestion);

export const useCreateAnswer = () => useWrite(createAnswer);

export const useUpdateAnswer = () =>
  useWrite(({ id, content }: { id: string; content: string }) => updateAnswer(id, { content }));

export const useDeleteAnswer = () => useWrite(deleteAnswer);

export const useMarkBest = () =>
  useWrite(({ questionId, answerId }: { questionId: string; answerId: string }) =>
    markBestAnswer(questionId, answerId),
  );

// the backend toggles, so it's always an up vote
export const useVote = () =>
  useWrite(({ kind, id }: { kind: "question" | "answer"; id: string }) =>
    kind === "question" ? voteQuestion(id, "up") : voteAnswer(id, "up"),
  );
