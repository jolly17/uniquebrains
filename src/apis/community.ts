import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { MY_POSTS } from "@/apis/myPosts";
import {
  countQuestionView,
  createAnswer,
  createQuestion,
  createTopic,
  deleteAnswer,
  deleteQuestion,
  getAllTopics,
  getAnswersByQuestion,
  getQuestionById,
  getTopicBySlug,
  listQuestions,
  markBestAnswer,
  removeAnswerImage,
  removeQuestionImage,
  updateAnswer,
  updateQuestion,
  voteAnswer,
  voteQuestion,
  withImage,
  type AnswerInput,
  type QuestionSort,
} from "@/services/communityService";
import { trackEvent } from "@/utils/analytics";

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
    // the prerender build is not a reader
    enabled: !navigator.userAgent.includes("ReactSnap"),
    staleTime: Infinity,
    gcTime: Infinity,
  });

// every write refreshes the lot, the lists are small. not the view counter, that would recount
function useWrite<T, R>(fn: (input: T) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [MY_POSTS] });
      return qc.invalidateQueries({ queryKey: [KEY], predicate: (q) => q.queryKey[1] !== "view" });
    },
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
    const created = await withImage(imageFile, (image_url) =>
      createQuestion({ ...question, image_url }),
    );
    trackEvent("question_asked");
    return created;
  });

export const useCreateTopic = () => useWrite(createTopic);

export const useUpdateQuestion = () =>
  useWrite(({ id, title }: { id: string; title: string }) => updateQuestion(id, { title }));

export const useDeleteQuestion = () => useWrite(deleteQuestion);

export const useRemoveQuestionImage = () =>
  useWrite(({ id, url }: { id: string; url: string }) => removeQuestionImage(id, url));

export const useCreateAnswer = () =>
  useWrite(async ({ imageFile, ...answer }: AnswerInput & { imageFile?: File | null }) => {
    const created = await withImage(imageFile, (image_url) =>
      createAnswer({ ...answer, image_url }),
    );
    trackEvent("answer_posted");
    return created;
  });

export const useUpdateAnswer = () =>
  useWrite(({ id, content }: { id: string; content: string }) => updateAnswer(id, { content }));

export const useDeleteAnswer = () => useWrite(deleteAnswer);

export const useRemoveAnswerImage = () =>
  useWrite(({ id, url }: { id: string; url: string }) => removeAnswerImage(id, url));

export const useMarkBest = () =>
  useWrite(({ questionId, answerId }: { questionId: string; answerId: string }) =>
    markBestAnswer(questionId, answerId),
  );

// the backend toggles, so it's always an up vote
export const useVote = () =>
  useWrite(({ kind, id }: { kind: "question" | "answer"; id: string }) =>
    kind === "question" ? voteQuestion(id, "up") : voteAnswer(id, "up"),
  );
