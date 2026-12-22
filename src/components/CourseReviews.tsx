import { zodResolver } from "@hookform/resolvers/zod";
import { Star } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { useCourseReviews, useSaveReview } from "@/apis/courses";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { HEADING } from "@/lib/styles";
import { cn } from "cn";
import { courseReviewSchema, type CourseReviewValues } from "@/schema/review";

type Props = { courseId: string; isEnrolled: boolean };

function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={`${rating} out of 5 stars`}
      className={cn("flex gap-0.5", className)}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden className={cn("size-4", rating >= n && "fill-current")} />
      ))}
    </span>
  );
}

export default function CourseReviews({ courseId, isEnrolled }: Props) {
  const { user } = useAuth();
  const { data: reviews = [], isLoading } = useCourseReviews(courseId);
  const mine = user ? reviews.find((r) => r.student_id === user.id) : undefined;
  const save = useSaveReview(courseId, mine?.id);
  const [open, setOpen] = useState(false);
  const form = useForm<CourseReviewValues>({
    resolver: zodResolver(courseReviewSchema),
    defaultValues: { rating: 5, comment: "" },
  });

  const average = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  const toggleForm = () => {
    if (!open && mine) form.reset({ rating: mine.rating, comment: mine.comment });
    setOpen(!open);
  };

  const submit = (values: CourseReviewValues) => {
    if (!user) return toast.error("Please log in to submit a review");
    if (!isEnrolled) return toast.error("You must be enrolled in this course to leave a review");
    save.mutate(
      { studentId: user.id, ...values },
      {
        onSuccess: () => {
          toast.success(mine ? "Review updated" : "Review submitted");
          setOpen(false);
        },
        onError: () => toast.error("Failed to submit review. Please try again."),
      },
    );
  };

  return (
    <section className="mx-auto max-w-page px-6 pb-16 md:px-12">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <h2 className={HEADING}>Student reviews</h2>
          {reviews.length > 0 && (
            <span className="flex items-center gap-2 text-lg">
              <Stars rating={Math.round(average)} />
              {average.toFixed(1)} from {reviews.length}{" "}
              {reviews.length === 1 ? "review" : "reviews"}
            </span>
          )}
        </div>
        {isEnrolled && user && (
          <Button type="button" onClick={toggleForm} variant="text" className="text-lg">
            {mine ? "Edit your review" : "Write a review"}
          </Button>
        )}
      </div>

      {open && (
        <Form {...form}>
          <Card variant="panel" asChild className="mb-8 flex max-w-2xl flex-col gap-5 p-6">
            <form onSubmit={form.handleSubmit(submit)}>
              <h3 className="text-2xl font-bold">
                {mine ? "Edit your review" : "Share your experience"}
              </h3>
              <FormField
                control={form.control}
                name="rating"
                render={({ field }) => (
                  <div className="flex flex-col gap-2">
                    <Label className="text-base">Rating</Label>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Button
                          key={n}
                          type="button"
                          aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
                          aria-pressed={field.value === n}
                          onClick={() => field.onChange(n)}
                          variant="ghost"
                          size="icon"
                          className="size-10 rounded-md p-1"
                        >
                          <Star
                            aria-hidden
                            className={cn(
                              "size-8",
                              field.value >= n ? "fill-current" : "opacity-40",
                            )}
                          />
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              />
              <FormField
                control={form.control}
                name="comment"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base">Your review</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        required
                        rows={4}
                        placeholder="Share your thoughts about this course..."
                        className="bg-card text-base md:text-base"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex items-center gap-5">
                <Button type="submit" isLoading={save.isPending} size="pill">
                  {save.isPending ? "Submitting..." : mine ? "Update review" : "Submit review"}
                </Button>
                <Button type="button" onClick={() => setOpen(false)} variant="text">
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        </Form>
      )}

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-3">
          <p role="status" className="sr-only">
            Loading reviews...
          </p>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} aria-hidden className="h-36 rounded-3xl" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <p className="text-lg text-muted-foreground">
          No reviews yet. Be the first to share your experience!
        </p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {reviews.map((r) => {
            const name = `${r.profiles?.first_name ?? ""} ${r.profiles?.last_name ?? ""}`.trim();
            return (
              <Card key={r.id} variant="panel" asChild className="flex flex-col gap-3 p-5">
                <article>
                  <div className="flex items-center gap-3">
                    <Avatar className="size-10 border-2 border-edge">
                      <AvatarImage src={r.profiles?.avatar_url ?? undefined} alt="" />
                      <AvatarFallback className="bg-courses font-bold">
                        {name
                          ? name
                              .split(" ")
                              .map((w) => w[0])
                              .join("")
                          : "D"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-1 flex-col">
                      <strong className="text-lg leading-tight">{name || "Deleted member"}</strong>
                      <span className="text-sm text-muted-foreground">
                        {new Date(r.created_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                    <Stars rating={r.rating} />
                  </div>
                  <p className="text-base leading-relaxed">{r.comment}</p>
                </article>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
