import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { z } from "zod";

import { AuthError, TextAreaField } from "@/components/AuthShell";
import { confirm } from "@/components/confirm";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { createComment, deleteComment, getCommentsByPage } from "@/services/contentCommentService";

type Comment = {
  id: string;
  user_id: string;
  comment_text: string;
  is_anonymous: boolean;
  created_at: string;
  profiles?: { first_name?: string; last_name?: string } | null;
};

const schema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Please enter a comment")
    .min(3, "Comment must be at least 3 characters long")
    .max(2000),
  anonymous: z.boolean(),
});
type Values = z.infer<typeof schema>;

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
  const [error, setError] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { text: "", anonymous: false },
  });
  const length = useWatch({ control: form.control, name: "text" }).length;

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

  const submit = async ({ text, anonymous }: Values) => {
    if (!user) return setError("Please log in to post a comment");
    setError("");
    try {
      const made = (await createComment(
        { contentPage, commentText: text, isAnonymous: anonymous },
        user.id,
      )) as Comment;
      setComments((prev) => [made, ...prev]);
      form.reset();
      toast.success("Comment posted successfully!");
    } catch (err) {
      console.error("Error posting comment:", err);
      setError((err as Error).message || "Failed to post comment. Please try again.");
    }
  };

  const remove = async (id: string) => {
    if (!user) return;
    const ok = await confirm({
      title: "Delete this comment?",
      description: "Are you sure you want to delete this comment?",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteComment(id, user.id);
      setComments((prev) => prev.filter((c) => c.id !== id));
      toast.success("Comment deleted successfully");
    } catch (err) {
      console.error("Error deleting comment:", err);
      setError("Failed to delete comment");
    }
  };

  return (
    <section className="mt-16 max-w-[70ch]">
      <h2 className="mb-2 text-[1.75rem] max-md:text-[1.5rem]">{title}</h2>
      <p className="mb-6 text-base text-(--muted-ink)">
        Share your thoughts, experiences, or questions with the community
      </p>

      <AuthError>{error}</AuthError>

      {user ? (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} noValidate>
            <Card className="gap-4 rounded-2xl border-(--line) bg-(--surface) p-6 max-md:p-4">
              <TextAreaField
                control={form.control}
                name="text"
                label=""
                rows={4}
                maxLength={2000}
                placeholder="Share your thoughts or experiences..."
                disabled={form.formState.isSubmitting}
              />
              <div className="-mt-2 text-right text-sm text-(--muted-ink)">{length}/2000</div>
              <div className="flex flex-wrap items-center justify-between gap-4 max-md:flex-col max-md:items-stretch">
                <FormField
                  control={form.control}
                  name="anonymous"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-3">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={(v) => field.onChange(v === true)}
                          className="size-5"
                        />
                      </FormControl>
                      <FormLabel className="text-base font-normal text-(--ink)">
                        Post anonymously
                      </FormLabel>
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  size="lg"
                  disabled={form.formState.isSubmitting}
                  className={cn(BTN_LIP.default, BTN_LIP.lg)}
                >
                  {form.formState.isSubmitting ? "Posting..." : "Post Comment"}
                </Button>
              </div>
            </Card>
          </form>
        </Form>
      ) : (
        <p className="text-base text-(--muted-ink) [&_a]:font-semibold [&_a]:text-(--brand-ink) [&_a]:no-underline [&_a:hover]:underline">
          <Link to="/login">Log in</Link> or <Link to="/register">sign up</Link> to join the
          discussion
        </p>
      )}

      <div className="mt-10">
        <div className="mb-4 text-base font-semibold text-(--muted-ink)">
          {loading ? "Loading..." : `${comments.length} comment${comments.length !== 1 ? "s" : ""}`}
        </div>

        {loading ? (
          <div className="flex flex-col gap-4">
            <p role="status" className="sr-only">
              Loading comments...
            </p>
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
          </div>
        ) : comments.length === 0 ? (
          <p className="text-base text-(--muted-ink)">
            No comments yet. Be the first to share your thoughts!
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {comments.map((c) => (
              <Card key={c.id} className="gap-3 rounded-2xl border-(--line) bg-(--surface) p-5">
                <div className="flex items-center justify-between gap-3 max-md:flex-col max-md:items-start">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-9">
                      <AvatarFallback className="bg-(--sec-tint) font-bold text-(--sec)">
                        {c.is_anonymous ? "?" : displayName(c).charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-base font-bold text-(--ink)">{displayName(c)}</span>
                  </div>
                  <span className="text-sm text-(--muted-ink)">{when(c.created_at)}</span>
                </div>
                <p className="leading-[1.6] wrap-break-word whitespace-pre-wrap text-(--ink)">
                  {c.comment_text}
                </p>
                {user && c.user_id === user.id && (
                  <div className="flex justify-end border-t border-(--line) pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => remove(c.id)}
                      title="Delete comment"
                      className={cn(BTN_LIP.outline, BTN_LIP.sm)}
                    >
                      Delete
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
