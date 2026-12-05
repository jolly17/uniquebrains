import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// thin wrapper over the shadcn dialog, same props the old modal had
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
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className={cn(
          "max-h-[90vh] gap-0 overflow-y-auto p-0 shadow-none sm:max-w-[600px]",
          className,
        )}
      >
        {children}
      </DialogContent>
    </Dialog>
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
    <div className="flex items-center justify-between gap-4 border-b-[1.5px] border-(--line) p-6">
      <DialogTitle className="text-xl leading-snug font-extrabold">{title}</DialogTitle>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onClose}
        disabled={disabled}
        aria-label="Close"
        className={closeClassName}
      >
        ×
      </Button>
    </div>
  );
}

export const MODAL_BODY = "flex flex-col gap-6 p-6";

export function ModalFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end gap-3 border-t-[1.5px] border-(--line) p-6 max-md:flex-col-reverse">
      {children}
    </div>
  );
}
