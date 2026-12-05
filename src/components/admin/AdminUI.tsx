import type { ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  const text = (
    <>
      <h1 className="m-0 mb-1 text-[1.75rem] max-md:text-[1.5rem]">{title}</h1>
      <p className="m-0 text-[1rem] text-(--muted-ink)">{subtitle}</p>
    </>
  );
  return (
    <div className="mb-6">
      {children ? (
        <div className="flex items-start justify-between gap-4 max-md:flex-col">
          <div>{text}</div>
          {children}
        </div>
      ) : (
        text
      )}
    </div>
  );
}

export const WARNING_TEXT = "text-[0.9375rem] font-medium text-(--danger)";

export function ConfirmDialog({
  title,
  busy,
  confirmLabel = "Delete",
  busyLabel = "Deleting...",
  onCancel,
  onConfirm,
  children,
}: {
  title: string;
  busy?: boolean;
  confirmLabel?: string;
  busyLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
  children: ReactNode;
}) {
  return (
    <AlertDialog open onOpenChange={(open) => !open && !busy && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="flex flex-col gap-2 [&>p]:m-0">{children}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            className={cn(BTN_LIP.destructive, cn(BTN_LIP.destructive, BTN_LIP.sm))}
            disabled={busy}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
          >
            {busy ? busyLabel : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
