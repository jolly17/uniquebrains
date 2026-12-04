import type { ReactNode } from "react";

import Modal from "@/components/Modal";
import { BTN_DANGER, BTN_SECONDARY, ERROR_BOX } from "@/lib/styles";
import { cn } from "@/lib/utils";

// courses picked up another page's header colours, the rest kept their own
export function PageHeader({
  title,
  subtitle,
  leaked,
  children,
}: {
  title: string;
  subtitle: string;
  leaked?: boolean;
  children?: ReactNode;
}) {
  const text = (
    <>
      <h1
        className={cn(
          "m-0 mb-2 text-[2rem] font-bold max-md:text-[1.5rem]",
          leaked ? "text-[light-dark(#1a1a1a,#f9fafb)]" : "text-[light-dark(#1f2937,#f9fafb)]",
        )}
      >
        {title}
      </h1>
      <p
        className={cn(
          "m-0 text-[1rem]",
          leaked ? "text-[light-dark(#666,#9ca3af)]" : "text-[#6b7280]",
        )}
      >
        {subtitle}
      </p>
    </>
  );
  return (
    <div className="mb-8">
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

export function SuccessBanner({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "mb-4 flex animate-slide-down items-center gap-3 rounded-lg border-l-4 border-[#10b981] bg-[#d1fae5] px-5 py-4 font-medium text-[#065f46]",
        className,
      )}
    >
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#065f46] text-[0.875rem] text-white">
        ✓
      </span>
      {children}
    </div>
  );
}

// every admin error ended up as the floating red box from the old error-message rules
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
    <div className={cn(ERROR_BOX, className)}>
      <span>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 cursor-pointer rounded-md border-none bg-transparent px-1 text-[1.25rem] font-medium text-[#991b1b] opacity-70 transition-opacity duration-200 hover:opacity-100"
      >
        ×
      </button>
    </div>
  );
}

// pages that scoped their own error rules got the padding and colour back
export const ERROR_SCOPED = "mb-4 px-5 py-4 text-[#991b1b]";

export const WARNING_TEXT =
  "mt-4! mb-2 rounded-sm border-l-4 border-[#ef4444] bg-[#fef2f2] p-4 text-[14px] leading-[1.5] font-medium text-[#dc2626]!";

const OFF = "disabled:cursor-not-allowed disabled:opacity-50";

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
    <Modal
      onClose={() => !busy && onCancel()}
      className="w-[90%] max-w-[400px] shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1)] max-md:m-0"
    >
      <h3 className="m-0 mb-4 text-[1.25rem] font-bold text-[light-dark(#1f2937,#f9fafb)]">
        {title}
      </h3>
      <div className="[&>p]:m-0 [&>p]:mb-2 [&>p]:leading-[1.5] [&>p]:text-[light-dark(#4b5563,#d1d5db)]">
        {children}
      </div>
      <div className="mt-6 flex justify-end gap-4 max-md:flex-col-reverse">
        <button type="button" className={cn(BTN_SECONDARY, OFF)} onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button
          type="button"
          className={cn(BTN_DANGER, OFF, "max-md:px-4")}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
