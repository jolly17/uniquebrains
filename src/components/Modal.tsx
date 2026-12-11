import type { ReactNode } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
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
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          "max-h-[90vh] max-w-[600px] overflow-y-auto rounded-3xl border-2 border-edge bg-card p-8 text-card-foreground shadow-hard max-md:m-4",
          className,
        )}
      >
        <DialogTitle className="sr-only">Dialog</DialogTitle>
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
    <div className="flex items-center justify-between border-b border-border p-6 max-md:p-4">
      <h2 className="m-0 mb-2 text-[1.5rem] font-semibold text-foreground">{title}</h2>
      <Button
        type="button"
        onClick={onClose}
        disabled={disabled}
        variant="ghost"
        size="icon"
        className={closeClassName}
        aria-label="Close dialog"
      >
        <X />
      </Button>
    </div>
  );
}

export const MODAL_BODY = "p-6 max-md:p-4";

export function ModalFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end gap-4 border-t border-border p-6 max-md:flex-col-reverse max-md:p-4 [&>button]:min-w-[120px]">
      {children}
    </div>
  );
}
