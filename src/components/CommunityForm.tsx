import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";

import BackButton from "@/components/BackButton";
import { BTN_CANCEL, BTN_SUBMIT } from "@/lib/styles";
import { cn } from "@/lib/utils";

// page shell for the ask-question and create-topic forms
export default function CommunityForm({
  back,
  title,
  subtitle,
  error,
  onSubmit,
  cancelTo,
  submitLabel,
  submitDisabled,
  children,
}: {
  back: { to: string; label: string };
  title: string;
  subtitle: string;
  error?: string;
  onSubmit: (e: FormEvent) => void;
  cancelTo: string;
  submitLabel: string;
  submitDisabled?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f8f9fa] px-5 py-10 max-md:px-4 max-md:py-5 dark:bg-[#111827]">
      <div className="mx-auto max-w-[800px]">
        <div className="mb-8">
          <BackButton to={back.to} label={back.label} />
          <h1 className="mb-2 text-[32px] font-bold text-[#1a1a1a] dark:text-[#f9fafb]">{title}</h1>
          <p className="text-[16px] text-[#666] dark:text-[#9ca3af]">{subtitle}</p>
        </div>

        <form
          onSubmit={onSubmit}
          className="rounded-2xl bg-white p-10 shadow-[0_4px_20px_rgba(0,0,0,0.08)] max-md:p-6 dark:bg-[#1f2937] dark:text-[#f9fafb]"
        >
          {error && (
            <div className="mt-1 mb-6 rounded-lg border border-[#fecaca] bg-[#fee] px-4 py-3 text-[14px] text-[#ef4444]">
              {error}
            </div>
          )}

          {children}

          <div className="mt-8 flex justify-end gap-4 border-t-2 border-[color:light-dark(#f0f0f0,#374151)] pt-6 max-md:flex-col">
            <Link to={cancelTo} className={cn(BTN_CANCEL, "max-md:w-full max-md:text-center")}>
              Cancel
            </Link>
            <button type="submit" disabled={submitDisabled} className={BTN_SUBMIT}>
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
