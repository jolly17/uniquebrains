
import { supabase } from '../lib/supabase';

export const CONTENT_PAGES = {
  NEURODIVERSITY: 'neurodiversity',
  SENSORY_DIFFERENCES: 'sensory_differences',
  HYGIENE_GUIDE: 'hygiene_guide'
  // Add new pages here for autocomplete, or just pass any string directly
};

export async function getCommentsByPage(contentPage, options = {}) {
  const { limit = 50, offset = 0 } = options;

  // First, get the comments
  const { data: comments, error } = await supabase
    .from('content_comments')
    .select('*')
    .eq('content_page', contentPage)
    .eq('is_approved', true)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error('Error fetching comments:', error);
    throw new Error('Failed to load comments');
  }

  if (!comments || comments.length === 0) {
    return [];
  }

  // Get unique user IDs (excluding anonymous)
  const userIds = [...new Set(comments.filter(c => !c.is_anonymous && c.user_id).map(c => c.user_id))];

  // Fetch profiles for those users
  let profilesMap = {};
  if (userIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, first_name, last_name')
      .in('id', userIds);

    if (profiles) {
      profilesMap = profiles.reduce((acc, p) => {
        acc[p.id] = p;
        return acc;
      }, {});
    }
  }

  // Merge profiles into comments
  return comments.map(comment => ({
    ...comment,
    profiles: comment.user_id ? profilesMap[comment.user_id] || null : null
  }));
}

export async function createComment(commentData, userId) {
  if (!userId) {
    throw new Error('You must be logged in to post a comment');
  }

  const { contentPage, commentText, isAnonymous = false } = commentData;

  // Validate content page identifier
  if (!contentPage || contentPage.trim().length < 1) {
    throw new Error('Content page identifier is required');
  }

  // Validate comment text
  if (!commentText || commentText.trim().length < 3) {
    throw new Error('Comment must be at least 3 characters long');
  }

  if (commentText.length > 2000) {
    throw new Error('Comment must be less than 2000 characters');
  }

  const { data, error } = await supabase
    .from('content_comments')
    .insert({
      content_page: contentPage,
      user_id: userId,
      comment_text: commentText.trim(),
      is_anonymous: isAnonymous
    })
    .select('*')
    .single();

  if (error) {
    console.error('Error creating comment:', error);
    throw new Error('Failed to post comment');
  }

  // Fetch the user's profile if not anonymous
  let profiles = null;
  if (!isAnonymous && userId) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, first_name, last_name')
      .eq('id', userId)
      .single();
    profiles = profile;
  }

  return { ...data, profiles };
}

export async function deleteComment(commentId, userId) {
  if (!userId) {
    throw new Error('You must be logged in to delete a comment');
  }

  const { error } = await supabase
    .from('content_comments')
    .delete()
    .eq('id', commentId)
    .eq('user_id', userId); // Ensure user owns the comment

  if (error) {
    console.error('Error deleting comment:', error);
    throw new Error('Failed to delete comment');
  }
}