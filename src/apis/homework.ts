import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  createHomework,
  deleteHomework,
  getHomework,
  getSubmissions,
  saveFeedback,
  submitHomework,
  type NewHomework,
} from "@/services/homeworkService";

const key = (courseId: string) => ["homework", courseId] as const;

export const useHomework = (courseId: string) =>
  useQuery({
    queryKey: [...key(courseId), "list"],
    queryFn: () => getHomework(courseId),
    enabled: !!courseId,
  });

export const useSubmissions = (courseId: string, userId?: string) =>
  useQuery({
    queryKey: [...key(courseId), "submissions", userId],
    queryFn: () => getSubmissions(courseId),
    enabled: !!courseId && !!userId,
  });

function useHomeworkWrite<T>(courseId: string, fn: (input: T) => Promise<void>, done?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      if (done) toast.success(done);
      return qc.invalidateQueries({ queryKey: key(courseId) });
    },
    onError: (error) => toast.error(error.message),
  });
}

export const useCreateHomework = (courseId: string) =>
  useHomeworkWrite(courseId, (hw: NewHomework) => createHomework(courseId, hw), "Homework created");

export const useDeleteHomework = (courseId: string) => useHomeworkWrite(courseId, deleteHomework);

export const useSubmitHomework = (courseId: string, studentId: string) =>
  useHomeworkWrite(
    courseId,
    (v: { homeworkId: string; content?: string; file?: File }) =>
      submitHomework(courseId, v.homeworkId, studentId, v),
    "Homework handed in",
  );

export const useSaveFeedback = (courseId: string) =>
  useHomeworkWrite(
    courseId,
    (v: { id: string; feedback: string }) => saveFeedback(v.id, v.feedback),
    "Feedback sent",
  );
