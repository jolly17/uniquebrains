import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { CHECK_LABEL, FORM_LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  resourceId: string;
  resourceName: string;
  onSubmitSuccess?: () => void;
};

const EMPTY = { rating: 5, reviewText: "", reviewerName: "", isAnonymous: false };

const BTN =
  "rounded-lg border-none px-6 py-3 text-[1rem] font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 max-md:w-full max-md:text-center";
const CANCEL = cn(
  BTN,
  "cursor-pointer bg-[#f3f4f6] text-[#374151] enabled:hover:bg-[#e5e7eb] dark:bg-[#374151] dark:text-[#e5e7eb] dark:enabled:hover:bg-[#4b5563]",
);
const SUBMIT = cn(
  BTN,
  "cursor-pointer bg-[#7c3aed] text-white shadow-[0_4px_12px_rgba(102,126,234,0.3)] enabled:hover:-translate-y-0.5 enabled:hover:bg-[#6d28d9] enabled:hover:shadow-[0_6px_20px_rgba(102,126,234,0.4)]",
);
const ACTIONS =
  "mt-6 flex justify-end gap-4 border-t border-[color:light-dark(#e5e7eb,#374151)] pt-6 max-sm:flex-col-reverse";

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
    <div
      onClick={onClose}
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-[600px] overflow-y-auto rounded-xl bg-white shadow-[0_10px_40px_rgba(0,0,0,0.2)] max-sm:max-h-[95vh] dark:bg-[#1f2937]"
      >
        <div className="flex items-center justify-between border-b border-[color:light-dark(#e5e7eb,#374151)] p-6 max-sm:p-4">
          <h2 className="m-0 text-[1.5rem] font-bold text-[color:light-dark(#1f2937,#f9fafb)] max-sm:text-[1.25rem]">
            {title}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="flex size-8 cursor-pointer items-center justify-center rounded border-none bg-transparent p-0 text-[2rem] text-[#6b7280] transition-all duration-200 hover:bg-[#f3f4f6] hover:text-[#1f2937] dark:hover:bg-[#374151] dark:hover:text-[#f9fafb]"
          >
            ×
          </button>
        </div>
        <div className="p-6 max-sm:p-4">{children}</div>
      </div>
    </div>
  );
}

export default function ReviewModal({
  isOpen,
  onClose,
  resourceId,
  resourceName,
  onSubmitSuccess,
}: Props) {
  const { user } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !isOpen) return;
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .single()
      .then(({ data, error }) => {
        if (!error && data?.full_name) setForm((f) => ({ ...f, reviewerName: data.full_name }));
      });
  }, [user, isOpen]);

  if (!isOpen) return null;

  if (!user) {
    return (
      <Shell title="Sign In Required" onClose={onClose}>
        <p className="m-0 text-[color:light-dark(#1f2937,#e5e7eb)]">
          You must be signed in to write a review.
        </p>
        <div className={ACTIONS}>
          <button type="button" onClick={onClose} className={CANCEL}>
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
            }}
            className={SUBMIT}
          >
            Sign In
          </button>
        </div>
      </Shell>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { error: submitError } = await supabase.from("care_reviews").insert({
        resource_id: resourceId,
        user_id: user.id,
        reviewer_name: form.isAnonymous ? "Anonymous" : form.reviewerName.trim(),
        rating: form.rating,
        review_text: form.reviewText.trim(),
        is_approved: true,
      });
      if (submitError) throw submitError;
      alert("Thank you! Your review has been submitted successfully.");
      onSubmitSuccess?.();
      setForm(EMPTY);
      onClose();
    } catch (err) {
      console.error("Error submitting review:", err);
      setError((err as Error).message || "Failed to submit review. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const required = <span className="text-[#ef4444]">*</span>;
  const group = "relative mb-6 flex flex-col gap-3";

  return (
    <Shell title="Write a Review" onClose={onClose}>
      <p className="m-0 mb-6 rounded-lg bg-[color:light-dark(#f9fafb,#111827)] p-4 text-[0.95rem] text-[#6b7280] dark:text-[#9ca3af]">
        Reviewing:{" "}
        <strong className="text-[color:light-dark(#1f2937,#f9fafb)]">{resourceName}</strong>
      </p>

      <form onSubmit={submit}>
        <div className={group}>
          <label htmlFor="rating" className={FORM_LABEL}>
            Rating {required}
          </label>
          <div className="mb-2 flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setForm((f) => ({ ...f, rating: star }))}
                aria-label={`Rate ${star} stars`}
                className={cn(
                  "cursor-pointer border-none bg-transparent p-0 text-[2rem] leading-none text-[#d1d5db] transition-all duration-200 hover:scale-110 hover:text-[#f59e0b] max-sm:text-[1.75rem]",
                  form.rating >= star && "scale-110 text-[#f59e0b]",
                )}
              >
                ★
              </button>
            ))}
          </div>
          <p className="m-0 text-[0.9rem] text-[#6b7280] dark:text-[#9ca3af]">
            {form.rating} star{form.rating !== 1 ? "s" : ""}
          </p>
        </div>

        <div className={group}>
          <label className={CHECK_LABEL}>
            <input
              type="checkbox"
              checked={form.isAnonymous}
              onChange={(e) => setForm((f) => ({ ...f, isAnonymous: e.target.checked }))}
              className="mr-2 cursor-pointer"
            />
            <span className="text-[15px] font-normal text-[color:light-dark(#374151,#e5e7eb)]">
              Post anonymously (your name will not be shown publicly)
            </span>
          </label>
        </div>

        <div className={group}>
          <label htmlFor="reviewText" className={FORM_LABEL}>
            Your Review {required}
          </label>
          <textarea
            id="reviewText"
            value={form.reviewText}
            onChange={(e) => setForm((f) => ({ ...f, reviewText: e.target.value }))}
            placeholder="Share your experience with this resource..."
            required
            rows={6}
            maxLength={1000}
            className="min-h-[120px] w-full resize-y rounded-lg border-2 border-[#e5e7eb] bg-white p-3 text-[1rem] transition-colors duration-200 focus:border-[#7c3aed] focus:outline-none"
          />
          <p className="absolute top-0 right-0 m-0 mt-2 text-right text-[0.85rem] text-[#9ca3af]">
            {form.reviewText.length}/1000 characters
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="fixed right-8 bottom-8 z-[1000] mb-4 max-w-[400px] rounded-lg border border-[#fecaca] bg-[#fee2e2] p-3 text-center text-[0.9rem] text-[#991b1b] shadow-[0_4px_12px_rgba(0,0,0,0.15)] max-md:right-4 max-md:bottom-4 max-md:left-4 max-md:max-w-none"
          >
            {error}
          </div>
        )}

        <div className={ACTIONS}>
          <button type="button" onClick={onClose} disabled={submitting} className={CANCEL}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              submitting ||
              (!form.isAnonymous && !form.reviewerName.trim()) ||
              !form.reviewText.trim()
            }
            className={SUBMIT}
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </button>
        </div>
      </form>
    </Shell>
  );
}
