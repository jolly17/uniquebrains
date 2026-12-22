import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { useIsMine } from "@/apis/myPosts";
import { useComments, useCreateComment, useDeleteComment, type Comment } from "@/apis/content";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { TEXT_LINK } from "@/lib/styles";
import { commentSchema, type CommentValues } from "@/schema/community";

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
      : "Deleted member";

// comment thread under any content page, keyed by a free-form page slug
export default function ContentComments({
  contentPage,
  title = "Share your experience",
}: {
  contentPage: string;
  title?: string;
}) {
  const { user } = useAuth();
  const isMine = useIsMine();
  const { data: comments = [], isLoading, isError } = useComments(contentPage);
  const create = useCreateComment(contentPage, user?.id ?? "");
  const remove = useDeleteComment(contentPage, user?.id ?? "");
  const form = useForm<CommentValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { text: "", anonymous: false },
  });
  const text = useWatch({ control: form.control, name: "text" });

  const submit = ({ text, anonymous }: CommentValues) =>
    create.mutate(
      { commentText: text, isAnonymous: anonymous },
      {
        onSuccess: () => {
          form.reset();
          toast.success("Comment posted");
        },
      },
    );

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
        <Form {...form}>
          <Card variant="panel" asChild className="flex flex-col gap-3.5 p-5">
            <form onSubmit={form.handleSubmit(submit)}>
              <FormField
                control={form.control}
                name="text"
                render={({ field }) => (
                  <FormItem className="gap-3.5">
                    <FormLabel className="sr-only">Your comment</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Share your thoughts or experiences..."
                        rows={4}
                        maxLength={MAX}
                        disabled={create.isPending}
                        className="min-h-32 resize-y text-[length:inherit]"
                      />
                    </FormControl>
                    <FormDescription className="self-end text-base">
                      {text.length}/{MAX}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <FormField
                  control={form.control}
                  name="anonymous"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="cursor-pointer text-[length:inherit]">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={(v) => field.onChange(v === true)}
                            disabled={create.isPending}
                            className="size-5"
                          />
                        </FormControl>
                        Post anonymously
                      </FormLabel>
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  size="pill"
                  isLoading={create.isPending}
                  disabled={!text.trim()}
                >
                  {create.isPending ? "Posting..." : "Post comment"}
                </Button>
              </div>
              {create.error && (
                <p role="alert" className="text-base font-semibold text-destructive">
                  {create.error.message || "Failed to post comment. Please try again."}
                </p>
              )}
            </form>
          </Card>
        </Form>
      ) : (
        <Card variant="panel" asChild className="p-5 text-base">
          <p>
            <Link to="/login" className={TEXT_LINK}>
              Log in
            </Link>{" "}
            or{" "}
            <Link to="/register" className={TEXT_LINK}>
              sign up
            </Link>{" "}
            to join the discussion
          </p>
        </Card>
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
            <Card key={i} variant="panel" className="space-y-3 p-5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </Card>
          ))}
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-4">
          {comments.map((c) => (
            <Card key={c.id} variant="panel" asChild className="p-5">
              <li>
                <div className="mb-2 flex flex-wrap items-center gap-3">
                  <Avatar>
                    <AvatarFallback className="bg-muted font-bold">
                      {c.is_anonymous ? "?" : displayName(c).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <strong className="text-base">{displayName(c)}</strong>
                  <span className="text-base text-muted-foreground">{when(c.created_at)}</span>
                </div>
                <p className="text-[0.95em] wrap-break-word whitespace-pre-wrap">
                  {c.comment_text}
                </p>
                {isMine(c.public_user_id, c.id) && (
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
            </Card>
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
