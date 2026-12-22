import { zodResolver } from "@hookform/resolvers/zod";
import { Star } from "lucide-react";
import type { ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";

import { useSubmitReview } from "@/apis/care";
import { useFullName } from "@/apis/profile";
import { authorName } from "@/components/community/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { cn } from "cn";
import { resourceReviewSchema, type ResourceReviewValues } from "@/schema/review";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  resourceId: string;
  resourceName: string;
};

const EMPTY = { rating: 5, reviewText: "", isAnonymous: false };

const ACTIONS = "mt-6 flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:justify-end";

function Shell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export default function ReviewModal({ isOpen, onClose, resourceId, resourceName }: Props) {
  const { user, profile } = useAuth();
  const form = useForm<ResourceReviewValues>({
    resolver: zodResolver(resourceReviewSchema),
    defaultValues: EMPTY,
  });
  const { isAnonymous, reviewText } = useWatch({ control: form.control }) as ResourceReviewValues;
  const reviewerName = useFullName(user?.id, isOpen).data ?? "";
  const review = useSubmitReview();
  const submitting = review.isPending;
  const error =
    review.error && (review.error.message || "Failed to submit review. Please try again.");

  if (!isOpen) return null;

  if (!user) {
    return (
      <Shell title="Sign in required" onClose={onClose}>
        <p className="m-0 text-foreground">You must be signed in to write a review.</p>
        <div className={ACTIONS}>
          <Button type="button" onClick={onClose} variant="outline">
            Close
          </Button>
          <Button
            type="button"
            onClick={() => {
              window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
            }}
          >
            Sign in
          </Button>
        </div>
      </Shell>
    );
  }

  const submit = (values: ResourceReviewValues) => {
    review.mutate(
      {
        resource_id: resourceId,
        user_id: user.id,
        reviewer_name: values.isAnonymous
          ? "Anonymous"
          : profile
            ? authorName(false, profile)
            : reviewerName.trim(),
        rating: values.rating,
        review_text: values.reviewText.trim(),
      },
      {
        onSuccess: () => {
          form.reset(EMPTY);
          onClose();
        },
      },
    );
  };

  const required = <span className="text-destructive">*</span>;
  const group = "relative mb-6 flex flex-col gap-3";

  return (
    <Shell title="Write a review" onClose={onClose}>
      <p className="m-0 mb-6 rounded-xl bg-muted p-4 text-sm text-muted-foreground">
        Reviewing: <strong className="text-foreground">{resourceName}</strong>
      </p>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)}>
          <FormField
            control={form.control}
            name="rating"
            render={({ field }) => (
              <div className={group} role="group" aria-labelledby="review-rating-label">
                <label id="review-rating-label" className="text-sm font-bold">
                  Rating {required}
                </label>
                <div className="mb-2 flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Button
                      key={star}
                      type="button"
                      onClick={() => field.onChange(star)}
                      aria-label={`Rate ${star} stars`}
                      aria-pressed={field.value === star}
                      variant="ghost"
                      size="icon"
                      className="size-11 text-primary"
                    >
                      <Star className={cn("size-7", field.value >= star && "fill-current")} />
                    </Button>
                  ))}
                </div>
                <p className="m-0 text-sm text-muted-foreground">
                  {field.value} star{field.value !== 1 ? "s" : ""}
                </p>
              </div>
            )}
          />

          <FormField
            control={form.control}
            name="isAnonymous"
            render={({ field }) => (
              <div className={group}>
                <Label
                  htmlFor="anonymous-review"
                  className="flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm hover:bg-muted"
                >
                  <Checkbox
                    id="anonymous-review"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                  />
                  <span className="font-normal text-foreground">
                    Post anonymously (your name will not be shown publicly)
                  </span>
                </Label>
              </div>
            )}
          />

          <FormField
            control={form.control}
            name="reviewText"
            render={({ field }) => (
              <FormItem className={group}>
                <FormLabel className="block text-sm leading-5 font-bold">
                  Your review {required}
                </FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="Share your experience with this resource..."
                    required
                    rows={6}
                    maxLength={1000}
                    className="min-h-32 resize-y text-base"
                  />
                </FormControl>
                <p className="m-0 text-right text-sm text-muted-foreground">
                  {field.value.length}/1000 characters
                </p>
                <FormMessage />
              </FormItem>
            )}
          />

          {error && (
            <Alert variant="destructive" className="p-3 text-sm">
              {error}
            </Alert>
          )}

          <div className={ACTIONS}>
            <Button type="button" onClick={onClose} disabled={submitting} variant="outline">
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={submitting}
              disabled={(!isAnonymous && !reviewerName.trim()) || !reviewText.trim()}
            >
              {submitting ? "Submitting..." : "Submit review"}
            </Button>
          </div>
        </form>
      </Form>
    </Shell>
  );
}
