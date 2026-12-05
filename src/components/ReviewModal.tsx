import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { BTN_LIP } from "@/lib/styles";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  resourceId: string;
  resourceName: string;
  onSubmitSuccess?: () => void;
};

const schema = z.object({
  rating: z.number().min(1).max(5),
  reviewText: z.string().trim().min(1, "Please write a few words").max(1000),
  reviewerName: z.string(),
  isAnonymous: z.boolean(),
});
type Values = z.infer<typeof schema>;

const EMPTY: Values = { rating: 5, reviewText: "", reviewerName: "", isAnonymous: false };

export default function ReviewModal({
  isOpen,
  onClose,
  resourceId,
  resourceName,
  onSubmitSuccess,
}: Props) {
  const { user } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: EMPTY });
  const { isSubmitting } = form.formState;

  useEffect(() => {
    if (!user || !isOpen) return;
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .single()
      .then(({ data, error }) => {
        if (!error && data?.full_name) form.setValue("reviewerName", data.full_name);
      });
  }, [user, isOpen, form]);

  const submit = async (v: Values) => {
    if (!user) return;
    if (!v.isAnonymous && !v.reviewerName.trim()) {
      form.setError("reviewerName", { message: "Add your name or post anonymously" });
      return;
    }
    setError(null);
    try {
      const { error: submitError } = await supabase.from("care_reviews").insert({
        resource_id: resourceId,
        user_id: user.id,
        reviewer_name: v.isAnonymous ? "Anonymous" : v.reviewerName.trim(),
        rating: v.rating,
        review_text: v.reviewText.trim(),
        is_approved: true,
      });
      if (submitError) throw submitError;
      toast.success("Thank you! Your review has been submitted successfully.");
      onSubmitSuccess?.();
      form.reset(EMPTY);
      onClose();
    } catch (err) {
      console.error("Error submitting review:", err);
      setError((err as Error).message || "Failed to submit review. Please try again.");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        {!user ? (
          <>
            <DialogHeader>
              <DialogTitle>Sign In Required</DialogTitle>
              <DialogDescription>You must be signed in to write a review.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" size="lg" className={BTN_LIP.outline} onClick={onClose}>
                Close
              </Button>
              <Button
                size="lg"
                className={BTN_LIP.default}
                onClick={() => {
                  window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
                }}
              >
                Sign In
              </Button>
            </DialogFooter>
          </>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-6">
              <DialogHeader>
                <DialogTitle>Write a Review</DialogTitle>
                <DialogDescription>
                  Reviewing: <strong className="text-(--ink)">{resourceName}</strong>
                </DialogDescription>
              </DialogHeader>

              <FormField
                control={form.control}
                name="rating"
                render={({ field }) => (
                  <FormItem className="gap-2">
                    <FormLabel>Rating *</FormLabel>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => field.onChange(star)}
                          aria-label={`Rate ${star} stars`}
                          className={cn(
                            "cursor-pointer rounded-md border-none bg-transparent p-1 text-[2rem] leading-none text-(--line) hover:text-(--sun)",
                            field.value >= star && "text-(--sun)",
                          )}
                        >
                          ★
                        </button>
                      ))}
                      <span className="ml-2 text-base text-(--muted-ink)">
                        {field.value} out of 5
                      </span>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isAnonymous"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center gap-3">
                    <FormControl>
                      <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                    <FormLabel className="m-0 font-semibold">
                      Post anonymously (your name will not be shown publicly)
                    </FormLabel>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="reviewText"
                render={({ field }) => (
                  <FormItem className="gap-2">
                    <FormLabel>Your Review *</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={5}
                        maxLength={1000}
                        placeholder="Share your experience with this resource..."
                        {...field}
                      />
                    </FormControl>
                    <p className="m-0 text-right text-[0.9375rem] text-(--muted-ink)">
                      {field.value.length}/1000 characters
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {error && (
                <p role="alert" className="m-0 text-base text-(--danger)">
                  {error}
                </p>
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className={BTN_LIP.outline}
                  onClick={onClose}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" size="lg" className={BTN_LIP.default} disabled={isSubmitting}>
                  {isSubmitting ? "Submitting..." : "Submit Review"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
