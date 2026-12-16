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
        variant="text"
        className="text-base"
        onClick={() => (user ? setOpen(true) : navigate("/login", { state: { from: pathname } }))}
      >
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
