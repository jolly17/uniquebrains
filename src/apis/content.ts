import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { MY_POSTS } from "@/apis/myPosts";
import { createComment, deleteComment, getCommentsByPage } from "@/services/contentCommentService";

export type Comment = {
  id: string;
  public_user_id: string | null;
  comment_text: string;
  is_anonymous: boolean;
  created_at: string;
  profiles?: { first_name?: string; last_name?: string } | null;
};

const key = (page: string) => ["content-comments", page];

export const useComments = (page: string) =>
  useQuery({ queryKey: key(page), queryFn: () => getCommentsByPage(page) as Promise<Comment[]> });

export const useCreateComment = (page: string, userId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { commentText: string; isAnonymous: boolean }) =>
      createComment({ contentPage: page, ...v }, userId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [MY_POSTS] });
      return qc.invalidateQueries({ queryKey: key(page) });
    },
  });
};

export const useDeleteComment = (page: string, userId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteComment(id, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: key(page) }),
  });
};
