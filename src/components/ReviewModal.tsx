import { useState, type FormEvent, type ReactNode } from "react";
import { Star } from "lucide-react";

import { useSubmitReview } from "@/apis/care";
import { useFullName } from "@/apis/profile";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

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
  const { user } = useAuth();
  const [form, setForm] = useState(EMPTY);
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

  const submit = (e: FormEvent) => {
    e.preventDefault();
    review.mutate(
      {
        resource_id: resourceId,
        user_id: user.id,
        reviewer_name: form.isAnonymous ? "Anonymous" : reviewerName.trim(),
        rating: form.rating,
        review_text: form.reviewText.trim(),
      },
      {
        onSuccess: () => {
          setForm(EMPTY);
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

      <form onSubmit={submit}>
        <div className={group} role="group" aria-labelledby="review-rating-label">
          <label id="review-rating-label" className="text-sm font-bold">
            Rating {required}
          </label>
          <div className="mb-2 flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Button
                key={star}
                type="button"
                onClick={() => setForm((f) => ({ ...f, rating: star }))}
                aria-label={`Rate ${star} stars`}
                aria-pressed={form.rating === star}
                variant="ghost"
                size="icon"
                className="size-11 text-primary"
              >
                <Star className={cn("size-7", form.rating >= star && "fill-current")} />
              </Button>
            ))}
          </div>
          <p className="m-0 text-sm text-muted-foreground">
            {form.rating} star{form.rating !== 1 ? "s" : ""}
          </p>
        </div>

        <div className={group}>
          <Label
            htmlFor="anonymous-review"
            className="flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm hover:bg-muted"
          >
            <Checkbox
              id="anonymous-review"
              checked={form.isAnonymous}
              onCheckedChange={(checked) =>
                setForm((f) => ({ ...f, isAnonymous: checked === true }))
              }
            />
            <span className="font-normal text-foreground">
              Post anonymously (your name will not be shown publicly)
            </span>
          </Label>
        </div>

        <div className={group}>
          <label htmlFor="reviewText" className="text-sm font-bold">
            Your review {required}
          </label>
          <Textarea
            id="reviewText"
            value={form.reviewText}
            onChange={(e) => setForm((f) => ({ ...f, reviewText: e.target.value }))}
            placeholder="Share your experience with this resource..."
            required
            rows={6}
            maxLength={1000}
            className="min-h-32 resize-y text-base"
          />
          <p className="absolute top-0 right-0 m-0 mt-2 text-right text-sm text-muted-foreground">
            {form.reviewText.length}/1000 characters
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        <div className={ACTIONS}>
          <Button type="button" onClick={onClose} disabled={submitting} variant="outline">
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={submitting}
            disabled={(!form.isAnonymous && !reviewerName.trim()) || !form.reviewText.trim()}
          >
            {submitting ? "Submitting..." : "Submit review"}
          </Button>
        </div>
      </form>
    </Shell>
  );
}
