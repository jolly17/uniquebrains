import { useCallback, useEffect, useState, type FormEvent } from "react";

import StarRating from "@/components/StarRating";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/lib/styles";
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

const EMPTY = "p-12 text-center text-[color:light-dark(#6b7280,#9ca3af)]";

export default function CourseReviews({ courseId, isEnrolled, onReviewSubmitted }: Props) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [mine, setMine] = useState<Review | null>(null);
  const [form, setForm] = useState({ rating: 5, comment: "" });
  const [submitting, setSubmitting] = useState(false);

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
      if (existing) setForm({ rating: existing.rating, comment: existing.comment });
    },
    [user],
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

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return alert("Please log in to submit a review");
    if (!isEnrolled) return alert("You must be enrolled in this course to leave a review");

    try {
      setSubmitting(true);
      const { error } = mine
        ? await supabase
            .from("reviews")
            .update({
              rating: form.rating,
              comment: form.comment,
              updated_at: new Date().toISOString(),
            })
            .eq("id", mine.id)
        : await supabase.from("reviews").insert([
            {
              course_id: courseId,
              student_id: user.id,
              rating: form.rating,
              comment: form.comment,
              is_published: true,
            },
          ]);
      if (error) throw error;

      alert(mine ? "Review updated successfully!" : "Review submitted successfully!");
      setShowForm(false);
      apply(await load());
      onReviewSubmitted?.();
    } catch (err) {
      console.error("Error submitting review:", err);
      alert("Failed to submit review. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const average = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <div className="my-12 rounded-xl bg-[light-dark(white,#1f2937)] p-8 shadow-[0_2px_8px_rgba(0,0,0,0.1)] max-md:p-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 max-md:flex-col max-md:items-start">
        <div className="flex items-center gap-4">
          <h2 className="m-0 text-[1.75rem] font-bold text-[color:light-dark(#1f2937,#f9fafb)]">
            Student Reviews
          </h2>
          {reviews.length > 0 && (
            <div className="flex items-center gap-4 max-md:flex-col max-md:items-start max-md:gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[2rem] font-bold text-[#f59e0b]">{average.toFixed(1)}</span>
                <StarRating rating={Number(average.toFixed(1))} size="medium" />
              </div>
              <span className="text-[0.9rem] text-[#6b7280]">
                ({reviews.length} {reviews.length === 1 ? "review" : "reviews"})
              </span>
            </div>
          )}
        </div>

        {isEnrolled && user && (
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="cursor-pointer rounded-lg border-none bg-[#4f46e5] px-6 py-3 text-[1rem] font-medium text-white transition-all duration-200 hover:-translate-y-px hover:bg-[#4338ca] max-md:w-full"
          >
            {mine ? "✏️ Edit Your Review" : "✍️ Write a Review"}
          </button>
        )}
      </div>

      {showForm && (
        <div className="mb-8 rounded-lg border-2 border-[#e5e7eb] bg-[#f9fafb] p-6 dark:border-[#374151] dark:bg-[#111827]">
          <form onSubmit={submit}>
            <h3 className="mb-6 text-[1.25rem] font-bold text-[#1f2937] dark:text-[#f9fafb]">
              {mine ? "Edit Your Review" : "Share Your Experience"}
            </h3>
            <div className="mb-6">
              <label className="mb-2 block font-medium text-[color:light-dark(#374151,#e5e7eb)]">
                Rating *
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setForm({ ...form, rating: star })}
                    className={cn(
                      "cursor-pointer border-none bg-transparent p-0 text-[2rem] opacity-30 transition-all duration-200 hover:scale-120",
                      form.rating >= star && "scale-110 opacity-100",
                    )}
                  >
                    ⭐
                  </button>
                ))}
                <span className="ml-2 text-[0.95rem] text-[#6b7280]">{form.rating} out of 5</span>
              </div>
            </div>
            <div className="mb-6">
              <label
                htmlFor="comment"
                className="mb-2 block font-medium text-[color:light-dark(#374151,#e5e7eb)]"
              >
                Your Review *
              </label>
              <textarea
                id="comment"
                value={form.comment}
                onChange={(e) => setForm({ ...form, comment: e.target.value })}
                required
                rows={4}
                placeholder="Share your thoughts about this course..."
                className="w-full resize-y rounded-md border border-[#d1d5db] p-3 font-[inherit] text-[1rem] transition-[border-color] duration-200 focus:border-[#4f46e5] focus:shadow-[0_0_0_3px_rgba(79,70,229,0.1)] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-4 max-md:flex-col">
              <button type="button" onClick={() => setShowForm(false)} className={BTN_SECONDARY}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={cn(BTN_PRIMARY, "disabled:cursor-not-allowed disabled:bg-[#9ca3af]")}
              >
                {submitting ? "Submitting..." : mine ? "Update Review" : "Submit Review"}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <>
          <p role="status" className="sr-only">
            Loading reviews...
          </p>
          <div aria-hidden="true" className="flex flex-col gap-6">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-6 dark:border-[#374151] dark:bg-[#111827]"
              >
                <div className="mb-4 flex items-start gap-4">
                  <Skeleton className="size-12 rounded-full" />
                  <div className="flex flex-col gap-2">
                    <Skeleton className="h-5 w-36" />
                    <Skeleton className="h-4 w-48" />
                  </div>
                </div>
                <Skeleton className="mb-2 h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))}
          </div>
        </>
      ) : reviews.length === 0 ? (
        <div className={EMPTY}>
          <p className="text-[18px]">No reviews yet. Be the first to share your experience!</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {reviews.map((r) => {
            const first = r.profiles?.first_name ?? "";
            const last = r.profiles?.last_name ?? "";
            return (
              <div
                key={r.id}
                className="rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-6 dark:border-[#374151] dark:bg-[#111827]"
              >
                <div className="mb-4 flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    {r.profiles?.avatar_url ? (
                      <img
                        src={r.profiles.avatar_url}
                        alt={`${first} ${last}`}
                        className="size-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex size-12 items-center justify-center rounded-full bg-linear-135 from-[#667eea] to-[#764ba2] text-[1.1rem] font-semibold text-white">
                        {first[0]}
                        {last[0]}
                      </div>
                    )}
                    <div className="flex-1">
                      <h4 className="mb-1 text-[1.1rem] font-bold text-[#1f2937] dark:text-[#f9fafb]">
                        {first} {last}
                      </h4>
                      <div className="flex items-center gap-4">
                        <StarRating rating={r.rating} size="small" />
                        <span className="mt-1 text-[0.875rem] text-[#6b7280]">
                          {new Date(r.created_at).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                <p className="m-0 text-[16px] leading-[1.6] text-[#374151] dark:text-[#d1d5db]">
                  {r.comment}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
