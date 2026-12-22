import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useReplyToCareReview } from "@/apis/professional";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { reviewReplySchema, type ReviewReplyValues } from "@/schema/professional";

import { BODY_P } from "../constants";
import { type Review } from "../types";
import { Section } from "./section";

function PracticeReplyForm({
  resourceId,
  reviewId,
  onDone,
}: {
  resourceId: string;
  reviewId: string;
  onDone: () => void;
}) {
  const reply = useReplyToCareReview(resourceId);
  const form = useForm<ReviewReplyValues>({
    resolver: zodResolver(reviewReplySchema),
    defaultValues: { reply: "" },
  });

  const submit = form.handleSubmit((v) =>
    reply.mutate({ reviewId, reply: v.reply }, { onSuccess: onDone }),
  );

  return (
    <Form {...form}>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
        <FormField
          control={form.control}
          name="reply"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Textarea rows={2} placeholder="Write a public reply from the practice..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex gap-2">
          <Button type="submit" size="sm" isLoading={reply.isPending}>
            Post reply
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  );
}

export function ReviewsSection({
  resourceId,
  reviews,
  reviewed,
  canReply,
  onWrite,
}: {
  resourceId: string;
  reviews: Review[];
  reviewed: boolean;
  canReply?: boolean;
  onWrite: () => void;
}) {
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  return (
    <Section title={`Reviews (${reviews.length})`}>
      {reviews.length > 0 ? (
        <div className="flex flex-col gap-4">
          {reviews.map((r) => (
            <Card variant="panel" key={r.id} className="p-5 shadow-none">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-semibold">{r.reviewer_name}</span>
                <span className="text-sm text-muted-foreground">
                  {new Date(r.created_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
              </div>
              <p className={BODY_P}>{r.review_text}</p>
              {r.provider_reply ? (
                <div className="mt-3 rounded-xl border border-border bg-muted p-3 text-sm">
                  <p className="mb-1 font-semibold text-foreground">Reply from the practice</p>
                  <p className="text-muted-foreground">{r.provider_reply}</p>
                </div>
              ) : canReply ? (
                replyingTo === r.id ? (
                  <PracticeReplyForm
                    resourceId={resourceId}
                    reviewId={r.id}
                    onDone={() => setReplyingTo(null)}
                  />
                ) : (
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="mt-2 h-auto p-0"
                    onClick={() => setReplyingTo(r.id)}
                  >
                    Reply as practice
                  </Button>
                )
              ) : null}
            </Card>
          ))}
        </div>
      ) : (
        <p className={BODY_P}>No reviews yet. Be the first to review this resource!</p>
      )}
      <Button onClick={onWrite} disabled={reviewed} size="pill" className="mt-6">
        {reviewed ? "You've already reviewed this resource" : "Write a review"}
      </Button>
    </Section>
  );
}
