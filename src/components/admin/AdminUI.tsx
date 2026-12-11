import type { ReactNode } from "react";
import { CheckCircle2, X } from "lucide-react";

import {
  PageDescription,
  PageHeader as Header,
  PageTitle,
} from "@/components/page";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const ADMIN_CARD = "rounded-xl border border-border bg-card text-card-foreground shadow-sm";

// title, blurb and optional actions on the right
export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <Header>
      <div className="min-w-0">
        <PageTitle>{title}</PageTitle>
        <PageDescription>{subtitle}</PageDescription>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </Header>
  );
}

export function SuccessBanner({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      className={cn(
        "mb-4 flex items-center gap-3 rounded-xl border border-success/30 bg-success/10 px-4 py-3 font-medium break-words text-foreground",
        className,
      )}
    >
      <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />
      <span className="min-w-0">{children}</span>
    </div>
  );
}

export function ErrorBanner({
  message,
  onDismiss,
  className,
}: {
  message: string;
  onDismiss: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "mb-4 flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-destructive",
        className,
      )}
    >
      <span className="min-w-0 break-words">{message}</span>
      <Button
        type="button"
        aria-label="Dismiss error"
        onClick={onDismiss}
        variant="ghost"
        size="icon-sm"
        className="shrink-0"
      >
        <X aria-hidden="true" />
      </Button>
    </div>
  );
}

export const WARNING_TEXT =
  "rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive";
