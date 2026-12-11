import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PILL, TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function ConfirmDelete({
  what,
  onConfirm,
  children,
}: {
  what: string;
  onConfirm: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this {what}?</DialogTitle>
          <DialogDescription className="text-base">This can't be undone.</DialogDescription>
        </DialogHeader>
        <DialogFooter className="items-center gap-4">
          <Button
            variant="link"
            className={cn(TEXT_LINK, "text-base")}
            onClick={() => setOpen(false)}
          >
            Keep it
          </Button>
          <Button
            variant="destructive"
            className={PILL}
            onClick={() => {
              setOpen(false);
              onConfirm();
            }}
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
