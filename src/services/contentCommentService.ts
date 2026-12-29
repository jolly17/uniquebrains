import { supabase } from "@/lib/supabase";
import { SHOWN_NAME } from "@/services/shared";

export const CONTENT_PAGES = {
  NEURODIVERSITY: "neurodiversity",
  SENSORY_DIFFERENCES: "sensory_differences",
  HYGIENE_GUIDE: "hygiene_guide",
};

import type { AuthorProfile } from "@/components/community/format";

type Author = NonNullable<AuthorProfile> & { id: string };
const AUTHOR = `id, ${SHOWN_NAME}, is_verified_professional, community_handle, avatar_key, identity_mode, public_name, public_photo_url`;
const COMMENT =
  "id, content_page, public_user_id, comment_text, is_anonymous, is_approved, created_at, updated_at";

export async function getCommentsByPage(contentPage: string, { limit = 50, offset = 0 } = {}) {
  const { data: comments, error } = await supabase
    .from("content_comments")
    .select(COMMENT)
    .eq("content_page", contentPage)
    .eq("is_approved", true)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) {
    console.error("Error fetching comments:", error);
    throw new Error("Failed to load comments");
  }
  if (!comments?.length) return [];

  const userIds = [...new Set(comments.flatMap((c) => c.public_user_id ?? []))];
  const authors: Record<string, Author> = {};
  if (userIds.length) {
    const { data } = await supabase.from("profiles").select(AUTHOR).in("id", userIds);
    for (const p of data ?? []) authors[p.id] = p;
  }

  return comments.map((c) => ({
    ...c,
    profiles: authors[c.public_user_id] || null,
  }));
}

export async function createComment(
  {
    contentPage,
    commentText,
    isAnonymous = false,
  }: { contentPage: string; commentText: string; isAnonymous?: boolean },
  userId: string,
) {
  if (!userId) throw new Error("You must be logged in to post a comment");
  if (!contentPage || contentPage.trim().length < 1) {
    throw new Error("Content page identifier is required");
  }
  if (!commentText || commentText.trim().length < 3) {
    throw new Error("Comment must be at least 3 characters long");
  }
  if (commentText.length > 2000) throw new Error("Comment must be less than 2000 characters");

  const { data, error } = await supabase
    .from("content_comments")
    .insert({
      content_page: contentPage,
      user_id: userId,
      comment_text: commentText.trim(),
      is_anonymous: isAnonymous,
    })
    .select(COMMENT)
    .single();
  if (error) {
    console.error("Error creating comment:", error);
    throw new Error("Failed to post comment");
  }

  let profiles: Author | null = null;
  if (!isAnonymous) {
    const { data: profile } = await supabase
      .from("profiles")
      .select(AUTHOR)
      .eq("id", userId)
      .single();
    profiles = profile;
  }
  return { ...data, profiles };
}

export async function deleteComment(commentId: string, userId: string) {
  if (!userId) throw new Error("You must be logged in to delete a comment");
  const { error } = await supabase.from("content_comments").delete().eq("id", commentId);
  if (error) {
    console.error("Error deleting comment:", error);
    throw new Error("Failed to delete comment");
  }
}
