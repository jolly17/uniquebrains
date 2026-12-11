import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";

import { PageField } from "@/components/page/PageField";
import { Button } from "@/components/ui/button";
import { CARD, PILL, TEXT_LINK } from "@/lib/styles";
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
    <>
      <PageField
        sectionId="community"
        title={title}
        description={subtitle}
        breadcrumbs={[{ label: back.label, path: back.to }, { label: title }]}
      />
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 md:py-10">
        <form onSubmit={onSubmit} className={cn(CARD, "p-5 sm:p-6 md:p-10")}>
          {error && (
            <div
              role="alert"
              className="mb-6 rounded-xl border-2 border-destructive px-4 py-3 text-base text-destructive"
            >
              {error}
            </div>
          )}

          {children}

          <div className="mt-8 flex flex-wrap items-center justify-end gap-x-6 gap-y-3 border-t border-border pt-6">
            <Link to={cancelTo} className={cn(TEXT_LINK, "text-base")}>
              Cancel
            </Link>
            <Button type="submit" disabled={submitDisabled} className={PILL}>
              {submitLabel}
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
