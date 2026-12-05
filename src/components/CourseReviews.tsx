import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import StarRating from "@/components/StarRating";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { BTN_LIP, SHEET } from "@/lib/styles";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Review = {
  id: string;
  student_id: string;
  rating: number;
  comment: string;
  created_at: string;
  profiles: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  } | null;
};

type Props = { courseId: string; isEnrolled: boolean; onReviewSubmitted?: () => void };

const schema = z.object({
  rating: z.number().min(1).max(5),
  comment: z.string().trim().min(1, "Please write a few words"),
});
type Values = z.infer<typeof schema>;

export default function CourseReviews({ courseId, isEnrolled, onReviewSubmitted }: Props) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [mine, setMine] = useState<Review | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { rating: 5, comment: "" },
  });
  const { isSubmitting } = form.formState;

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("reviews")
      .select("*, profiles:student_id (id, first_name, last_name, avatar_url)")
      .eq("course_id", courseId)
      .eq("is_published", true)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as unknown as Review[];
  }, [courseId]);

  const apply = useCallback(
    (list: Review[]) => {
      setReviews(list);
      const existing = user ? (list.find((r) => r.student_id === user.id) ?? null) : null;
      setMine(existing);
      if (existing) form.reset({ rating: existing.rating, comment: existing.comment });
    },
    [user, form],
  );

  useEffect(() => {
    let live = true;
    load()
      .then((list) => live && apply(list))
      .catch((err) => console.error("Error fetching reviews:", err))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [load, apply]);

  const submit = async (v: Values) => {
    if (!user) return toast.error("Please log in to submit a review");
    if (!isEnrolled) return toast.error("You must be enrolled in this course to leave a review");

    try {
      const { error } = mine
        ? await supabase
            .from("reviews")
            .update({ rating: v.rating, comment: v.comment, updated_at: new Date().toISOString() })
            .eq("id", mine.id)
        : await supabase.from("reviews").insert([
            {
              course_id: courseId,
              student_id: user.id,
              rating: v.rating,
              comment: v.comment,
              is_published: true,
            },
          ]);
      if (error) throw error;

      toast.success(mine ? "Review updated successfully!" : "Review submitted successfully!");
      setOpen(false);
      apply(await load());
      onReviewSubmitted?.();
    } catch (err) {
      console.error("Error submitting review:", err);
      toast.error("Failed to submit review. Please try again.");
    }
  };

  const average = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-2xl text-(--ink)">Student Reviews</h2>
          {reviews.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold text-(--ink)">{average.toFixed(1)}</span>
              <StarRating rating={average} size="medium" />
              <span className="text-base text-(--muted-ink)">
                ({reviews.length} {reviews.length === 1 ? "review" : "reviews"})
              </span>
            </div>
          )}
        </div>
        {isEnrolled && user && (
          <Button size="lg" className={BTN_LIP.default} onClick={() => setOpen(true)}>
            {mine ? "Edit Your Review" : "Write a Review"}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          <p role="status" className="sr-only">
            Loading reviews...
          </p>
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      ) : reviews.length === 0 ? (
        <p className="m-0 text-base text-(--muted-ink)">
          No reviews yet. Be the first to share your experience!
        </p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-2 gap-6 p-0 max-tablet:grid-cols-1">
          {reviews.map((r) => {
            const first = r.profiles?.first_name ?? "";
            const last = r.profiles?.last_name ?? "";
            return (
              <li key={r.id} className={cn(SHEET, "flex flex-col gap-3 p-5")}>
                <div className="flex items-center gap-3">
                  <Avatar className="size-10">
                    {r.profiles?.avatar_url && <AvatarImage src={r.profiles.avatar_url} alt="" />}
                    <AvatarFallback className="bg-(--sec-tint) font-bold text-(--sec)">
                      {first[0]}
                      {last[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col">
                    <span className="font-bold text-(--ink)">
                      {first} {last}
                    </span>
                    <span className="text-[0.9375rem] text-(--muted-ink)">
                      {new Date(r.created_at).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <StarRating rating={r.rating} size="small" className="ml-auto" />
                </div>
                <p className="m-0 text-base leading-relaxed text-(--ink)">{r.comment}</p>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-6">
              <DialogHeader>
                <DialogTitle>{mine ? "Edit Your Review" : "Share Your Experience"}</DialogTitle>
                <DialogDescription>
                  Tell other families what this course was like.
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
                          aria-label={`Rate ${star} stars`}
                          onClick={() => field.onChange(star)}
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
                name="comment"
                render={({ field }) => (
                  <FormItem className="gap-2">
                    <FormLabel>Your Review *</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={5}
                        placeholder="Share your thoughts about this course..."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className={BTN_LIP.outline}
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="lg" className={BTN_LIP.default} disabled={isSubmitting}>
                  {isSubmitting ? "Submitting..." : mine ? "Update Review" : "Submit Review"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
