import { Flag } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import ReportDialog from "@/components/ReportDialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import type { ReportKind } from "@/schema/report";

export function ReportButton({ kind, targetId }: { kind: ReportKind; targetId: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="h-8 gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:text-destructive"
        onClick={() => (user ? setOpen(true) : navigate("/login", { state: { from: pathname } }))}
      >
        <Flag className="size-3.5" aria-hidden="true" />
        Report
      </Button>
      {open && user && (
        <ReportDialog
          kind={kind}
          targetId={targetId}
          userId={user.id}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
