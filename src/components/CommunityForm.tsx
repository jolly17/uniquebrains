import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import BackButton from "@/components/BackButton";
import { Button } from "@/components/ui/button";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";

// page shell for the ask-question and create-topic forms, the form itself goes in children
export default function CommunityForm({
  back,
  title,
  subtitle,
  error,
  cancelTo,
  submitLabel,
  submitDisabled,
  children,
}: {
  back: { to: string; label: string };
  title: string;
  subtitle: string;
  error?: string;
  cancelTo: string;
  submitLabel: string;
  submitDisabled?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="max-w-[44rem]">
      <div className="mb-8">
        <BackButton to={back.to} label={back.label} />
        <h1 className="mb-2 text-[2rem] text-(--ink)">{title}</h1>
        <p className="text-lg text-(--muted-ink)">{subtitle}</p>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border-[1.5px] border-(--danger) bg-(--color-danger-light) px-4 py-3 text-base text-(--ink)">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-6">{children}</div>

      <div className="mt-8 flex justify-end gap-3 max-md:flex-col-reverse">
        <Button asChild variant="outline" size="lg" className={cn(BTN_LIP.outline, BTN_LIP.lg)}>
          <Link to={cancelTo}>Cancel</Link>
        </Button>
        <Button
          type="submit"
          size="lg"
          disabled={submitDisabled}
          className={cn(BTN_LIP.default, BTN_LIP.lg)}
        >
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
