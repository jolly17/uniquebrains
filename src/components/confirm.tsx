import { useSyncExternalStore } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Ask = {
  title: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
};
type Pending = Ask & { resolve: (ok: boolean) => void };

let pending: Pending | null = null;
const listeners = new Set<() => void>();
const set = (p: Pending | null) => {
  pending = p;
  listeners.forEach((l) => l());
};

// drop-in for window.confirm: `if (!(await confirm({ title: "Delete this?" }))) return;`
// eslint-disable-next-line react-refresh/only-export-components
export function confirm(ask: Ask | string) {
  const opts = typeof ask === "string" ? { title: ask } : ask;
  return new Promise<boolean>((resolve) => set({ ...opts, resolve }));
}

// mounted once in App
export function ConfirmHost() {
  const p = useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => pending,
  );
  const close = (ok: boolean) => {
    p?.resolve(ok);
    set(null);
  };

  return (
    <AlertDialog open={!!p} onOpenChange={(open) => !open && close(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{p?.title}</AlertDialogTitle>
          {p?.description && <AlertDialogDescription>{p.description}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => close(false)}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => close(true)}
            className={
              p?.destructive ? "bg-destructive text-white hover:bg-destructive/90" : undefined
            }
          >
            {p?.confirmLabel ?? "OK"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
