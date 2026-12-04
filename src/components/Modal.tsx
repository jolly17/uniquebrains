import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

// the old .modal-overlay/.modal-content pair as it rendered once the leaks settled
export default function Modal({
  onClose,
  className,
  children,
}: {
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/50 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "max-h-[90vh] w-full max-w-[600px] overflow-y-auto rounded-xl bg-white p-8 shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_10px_10px_-5px_rgba(0,0,0,0.04)] max-md:m-4 dark:bg-[#1f2937]",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function ModalHeader({
  title,
  onClose,
  disabled,
  closeClassName,
}: {
  title: string;
  onClose: () => void;
  disabled?: boolean;
  closeClassName?: string;
}) {
  return (
    <div className="flex items-center justify-between border-b border-(--border-color) p-6 max-md:p-4">
      <h2 className="m-0 mb-2 text-[1.5rem] font-semibold text-(--text-primary)">{title}</h2>
      <button
        type="button"
        onClick={onClose}
        disabled={disabled}
        className={cn(
          "flex size-8 cursor-pointer items-center justify-center rounded-sm bg-transparent p-0 text-[2rem] text-(--text-secondary) hover:bg-black/5 hover:text-(--text-primary)",
          closeClassName,
        )}
      >
        ×
      </button>
    </div>
  );
}

export const MODAL_BODY = "p-6 max-md:p-4";

export function ModalFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end gap-4 border-t border-(--border-color) p-6 max-md:flex-col-reverse max-md:p-4 [&>button]:min-w-[120px]">
      {children}
    </div>
  );
}
