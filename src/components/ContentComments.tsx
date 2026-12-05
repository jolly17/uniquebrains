import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { AUTH_INPUT, AUTH_TEXT_INPUT } from "@/components/AuthShell";
import { useAuth } from "@/context/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { CHAR_COUNT, FORM_GROUP } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { createComment, deleteComment, getCommentsByPage } from "@/services/contentCommentService";

type Comment = {
  id: string;
  user_id: string;
  comment_text: string;
  is_anonymous: boolean;
  created_at: string;
  profiles?: { first_name?: string; last_name?: string } | null;
};

const CARD = "rounded-xl bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:bg-[#1f2937]";

function when(ts: string) {
  const d = new Date(ts);
  const now = new Date();
  const hours = (+now - +d) / 3_600_000;
  if (hours < 1) {
    const mins = Math.floor(hours * 60);
    return mins <= 1 ? "Just now" : `${mins} minutes ago`;
  }
  if (hours < 24) return `${Math.floor(hours)} hour${hours >= 2 ? "s" : ""} ago`;
  if (hours < 48) return "Yesterday";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

const displayName = (c: Comment) =>
  c.is_anonymous
    ? "Anonymous"
    : c.profiles?.first_name
      ? `${c.profiles.first_name} ${c.profiles.last_name || ""}`.trim()
      : "User";

// comment thread under any content page, keyed by a free-form page slug
export default function ContentComments({
  contentPage,
  title = "Community Discussion",
}: {
  contentPage: string;
  title?: string;
}) {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [text, setText] = useState("");
  const [anonymous, setAnonymous] = useState(false);

  useEffect(() => {
    let live = true;
    getCommentsByPage(contentPage)
      .then((data: Comment[]) => live && setComments(data))
      .catch((err: unknown) => {
        console.error("Error loading comments:", err);
        if (live) setError("Failed to load comments. Please try again.");
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [contentPage]);

  const flash = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(""), 3000);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return setError("Please log in to post a comment");
    const body = text.trim();
    if (!body) return setError("Please enter a comment");
    if (body.length < 3) return setError("Comment must be at least 3 characters long");
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const made = (await createComment(
        { contentPage, commentText: body, isAnonymous: anonymous },
        user.id,
      )) as Comment;
      setComments((prev) => [made, ...prev]);
      setText("");
      setAnonymous(false);
      flash("Comment posted successfully!");
    } catch (err) {
      console.error("Error posting comment:", err);
      setError((err as Error).message || "Failed to post comment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (id: string) => {
    if (!user || !confirm("Are you sure you want to delete this comment?")) return;
    try {
      await deleteComment(id, user.id);
      setComments((prev) => prev.filter((c) => c.id !== id));
      flash("Comment deleted successfully");
    } catch (err) {
      console.error("Error deleting comment:", err);
      setError("Failed to delete comment");
    }
  };

  return (
    <div className="mt-12 rounded-2xl border border-[light-dark(#e2e8f0,#374151)] bg-linear-135 from-[light-dark(#f8fafc,#111827)] to-[light-dark(#f1f5f9,#111827)] p-8 max-md:mt-8 max-md:p-6 max-xs:rounded-xl max-xs:p-4">
      <div className="mb-8 text-center">
        <h2 className="m-0 mb-2 text-[1.75rem] text-[light-dark(#1e293b,#f3f4f6)] max-md:text-[1.5rem] max-xs:text-[1.25rem]">
          💬 {title}
        </h2>
        <p className="m-0 text-[1rem] text-[#64748b]">
          Share your thoughts, experiences, or questions with the community
        </p>
      </div>

      <div className="mb-8">
        {user ? (
          <form onSubmit={submit} className={cn(CARD, "p-6 max-md:p-4")}>
            <div className={FORM_GROUP}>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Share your thoughts or experiences..."
                rows={4}
                maxLength={2000}
                disabled={submitting}
                className={cn(
                  AUTH_INPUT,
                  AUTH_TEXT_INPUT,
                  "min-h-[200px] resize-y bg-white focus:border-[#3b82f6] disabled:cursor-not-allowed disabled:bg-[#f8fafc] dark:bg-[#111827] dark:text-[#f9fafb]",
                )}
              />
              <div className="mt-1 flex justify-end">
                <span className={CHAR_COUNT}>{text.length}/2000</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 max-md:flex-col max-md:items-stretch">
              <label className="flex cursor-pointer items-center gap-2 text-[0.9rem] text-[light-dark(#475569,#d1d5db)]">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                  disabled={submitting}
                  className="size-[18px] cursor-pointer accent-[#3b82f6]"
                />
                <span>Post anonymously</span>
              </label>
              <button
                type="submit"
                disabled={submitting || !text.trim()}
                className="cursor-pointer rounded-lg bg-[#3b82f6] px-6 py-3 text-[1rem] font-semibold text-white transition-all duration-200 hover:enabled:-translate-y-px hover:enabled:bg-[#2563eb] disabled:cursor-not-allowed disabled:bg-[#94a3b8] disabled:opacity-60 max-md:w-full"
              >
                {submitting ? "Posting..." : "Post Comment"}
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[0.9rem] text-[#dc2626]">
                {error}
              </div>
            )}
            {success && (
              <div className="mt-4 rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-[0.9rem] text-[#16a34a]">
                {success}
              </div>
            )}
          </form>
        ) : (
          <div className={cn(CARD, "p-10 text-center text-[#5C7A99]")}>
            <p className="m-0 text-[1rem] text-[light-dark(#475569,#9ca3af)] [&_a]:font-semibold [&_a]:text-[#667eea] [&_a]:no-underline [&_a:hover]:underline">
              <Link to="/login">Log in</Link> or <Link to="/signup">sign up</Link> to join the
              discussion
            </p>
          </div>
        )}
      </div>

      <div className="mt-6">
        <div className="mb-4 text-[0.9rem] font-medium text-[#64748b]">
          {loading ? (
            <Skeleton aria-hidden="true" className="h-5 w-24" />
          ) : (
            `${comments.length} comment${comments.length !== 1 ? "s" : ""}`
          )}
        </div>

        {loading ? (
          <>
            <p role="status" className="sr-only">
              Loading comments...
            </p>
            <div aria-hidden="true" className="flex flex-col gap-4">
              {Array.from({ length: 2 }, (_, i) => (
                <div key={i} className={cn(CARD, "space-y-3 p-5")}>
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-9 rounded-full" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ))}
            </div>
          </>
        ) : comments.length === 0 ? (
          <div className={cn(CARD, "px-8 py-12 text-center")}>
            <div className="mb-4 text-[3rem]">💭</div>
            <p className="m-0 text-[1rem] text-[light-dark(#64748b,#9ca3af)]">
              No comments yet. Be the first to share your thoughts!
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {comments.map((c) => (
              <div
                key={c.id}
                className={cn(
                  CARD,
                  "p-5 transition-shadow duration-200 hover:shadow-[0_4px_6px_rgba(0,0,0,0.1)]",
                )}
              >
                <div className="mb-3 flex items-center justify-between max-md:flex-col max-md:items-start max-md:gap-2">
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-full bg-linear-135 from-[#3b82f6] to-[#8b5cf6] text-[0.9rem] font-semibold text-white max-xs:size-8 max-xs:text-[0.8rem]">
                      {c.is_anonymous ? "👤" : displayName(c).charAt(0).toUpperCase()}
                    </span>
                    <span className="text-[0.95rem] font-semibold text-[light-dark(#1e293b,#f3f4f6)]">
                      {displayName(c)}
                    </span>
                  </div>
                  <span className="text-[0.8rem] text-[#94a3b8] max-md:ml-12 max-xs:ml-11">
                    {when(c.created_at)}
                  </span>
                </div>
                <div className="mb-3">
                  <p className="m-0 leading-[1.6] wrap-break-word whitespace-pre-wrap text-[light-dark(#475569,#d1d5db)]">
                    {c.comment_text}
                  </p>
                </div>
                {user && c.user_id === user.id && (
                  <div className="flex justify-end border-t border-[light-dark(#f1f5f9,#374151)] pt-2">
                    <button
                      type="button"
                      onClick={() => remove(c.id)}
                      title="Delete comment"
                      className="cursor-pointer rounded-md border border-[#fecaca] bg-transparent px-3 py-[0.4rem] text-[0.8rem] text-[#dc2626] transition-all duration-200 hover:border-[#dc2626] hover:bg-[#fef2f2]"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
