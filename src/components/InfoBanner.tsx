import type { ReactNode } from "react";

import { Alert } from "@/components/ui/alert";

export default function InfoBanner({ icon, children }: { icon?: boolean; children: ReactNode }) {
  return (
    <Alert className="mb-4 p-4">
      {icon && <span className="shrink-0 text-[1.25rem]">ℹ️</span>}
      <p>{children}</p>
    </Alert>
  );
}
