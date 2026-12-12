import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function DeleteAccountCard() {
  const [open, setOpen] = useState(false);

  return (
    <Card className="border-destructive/60">
      <CardHeader>
        <CardTitle className="text-xl">Delete account</CardTitle>
        <CardDescription className="text-base">
          Permanently delete your account and all associated data. This action cannot be undone.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button type="button" variant="destructive" onClick={() => setOpen(true)}>
          Delete account
        </Button>
      </CardContent>
      {open && (
        <ConfirmDialog
          title="Delete your account?"
          confirmLabel="Delete account"
          onCancel={() => setOpen(false)}
          onConfirm={() => {
            setOpen(false);
            toast.info("Account deletion will be implemented soon.");
          }}
        >
          <p>This action cannot be undone and all your data will be permanently deleted.</p>
        </ConfirmDialog>
      )}
    </Card>
  );
}
