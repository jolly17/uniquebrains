import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";

import { PageField } from "@/components/page/PageField";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TEXT_LINK, TAP } from "@/lib/styles";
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
  isSubmitting,
  children,
}: {
  back: { to: string; label: string };
  title: string;
  subtitle: string;
  error?: string;
  onSubmit: (e: FormEvent) => void;
  cancelTo: string;
  submitLabel: string;
  isSubmitting?: boolean;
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
        <Card variant="panel" asChild className="p-5 sm:p-6 md:p-10">
          <form onSubmit={onSubmit}>
            {error && (
              <Alert variant="destructive" className="mb-6 text-base font-normal">
                {error}
              </Alert>
            )}

            {children}

            <div className="mt-8 flex flex-wrap items-center justify-end gap-x-6 gap-y-3 border-t border-border pt-6">
              <Link to={cancelTo} className={cn(TEXT_LINK, TAP, "text-base")}>
                Cancel
              </Link>
              <Button type="submit" isLoading={isSubmitting} size="pill">
                {submitLabel}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
