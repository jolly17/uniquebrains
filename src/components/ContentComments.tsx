import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { useComments, useCreateComment, useDeleteComment, type Comment } from "@/apis/content";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { CARD, PILL, TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";

const MAX = 2000;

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
  title = "Share your experience",
}: {
  contentPage: string;
  title?: string;
}) {
  const { user } = useAuth();
  const { data: comments = [], isLoading, isError } = useComments(contentPage);
  const create = useCreateComment(contentPage, user?.id ?? "");
  const remove = useDeleteComment(contentPage, user?.id ?? "");
  const [text, setText] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return setError("Please enter a comment");
    if (body.length < 3) return setError("Comment must be at least 3 characters long");
    setError("");
    create.mutate(
      { commentText: body, isAnonymous: anonymous },
      {
        onSuccess: () => {
          setText("");
          setAnonymous(false);
          toast.success("Comment posted");
        },
        onError: (err) => setError(err.message || "Failed to post comment. Please try again."),
      },
    );
  };

  const confirmRemove = (id: string) => {
    if (!confirm("Are you sure you want to delete this comment?")) return;
    remove.mutate(id, {
      onSuccess: () => toast.success("Comment deleted"),
      onError: () => toast.error("Failed to delete comment"),
    });
  };

  return (
    <section className="mt-4 max-w-4xl">
      <h2 className="mb-1.5 text-4xl leading-tight font-bold tracking-tight">{title}</h2>
      <p className="mb-5 text-muted-foreground">
        Share your thoughts, experiences, or questions with the community
      </p>

      {user ? (
        <form onSubmit={submit} className={cn(CARD, "flex flex-col gap-3.5 p-5")}>
          <Label htmlFor={`comment-${contentPage}`} className="sr-only">
            Your comment
          </Label>
          <Textarea
            id={`comment-${contentPage}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Share your thoughts or experiences..."
            rows={4}
            maxLength={MAX}
            disabled={create.isPending}
            className="min-h-32 resize-y text-[length:inherit]"
          />
          <span className="self-end text-base text-muted-foreground">
            {text.length}/{MAX}
          </span>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Label className="cursor-pointer text-[length:inherit]">
              <Checkbox
                checked={anonymous}
                onCheckedChange={(v) => setAnonymous(v === true)}
                disabled={create.isPending}
                className="size-5"
              />
              Post anonymously
            </Label>
            <Button type="submit" className={PILL} disabled={create.isPending || !text.trim()}>
              {create.isPending ? "Posting..." : "Post comment"}
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-base font-semibold text-destructive">
              {error}
            </p>
          )}
        </form>
      ) : (
        <p className={cn(CARD, "p-5 text-base")}>
          <Link to="/login" className={TEXT_LINK}>
            Log in
          </Link>{" "}
          or{" "}
          <Link to="/signup" className={TEXT_LINK}>
            sign up
          </Link>{" "}
          to join the discussion
        </p>
      )}

      <p className="mt-4 text-base font-semibold text-muted-foreground">
        {isLoading ? (
          <Skeleton aria-hidden className="h-5 w-24" />
        ) : (
          `${comments.length} comment${comments.length !== 1 ? "s" : ""}`
        )}
      </p>

      {isError && (
        <p role="alert" className="mt-3 text-base font-semibold text-destructive">
          Failed to load comments. Please try again.
        </p>
      )}

      {isLoading ? (
        <div aria-hidden className="mt-4 flex flex-col gap-4">
          {[0, 1].map((i) => (
            <div key={i} className={cn(CARD, "space-y-3 p-5")}>
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ))}
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-4">
          {comments.map((c) => (
            <li key={c.id} className={cn(CARD, "p-5")}>
              <div className="mb-2 flex flex-wrap items-center gap-3">
                <Avatar>
                  <AvatarFallback className="bg-muted font-bold">
                    {c.is_anonymous ? "?" : displayName(c).charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <strong className="text-base">{displayName(c)}</strong>
                <span className="text-base text-muted-foreground">{when(c.created_at)}</span>
              </div>
              <p className="text-[0.95em] wrap-break-word whitespace-pre-wrap">{c.comment_text}</p>
              {user && c.user_id === user.id && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => confirmRemove(c.id)}
                  className="mt-2 text-base text-destructive"
                >
                  <Trash2 /> Delete
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!isLoading && !isError && comments.length === 0 && (
        <p className="mt-2 text-base text-muted-foreground">
          No comments yet. Be the first to share your thoughts!
        </p>
      )}
    </section>
  );
}
