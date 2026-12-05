import type { ReactNode } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { NOTE } from "@/lib/styles";
import { cn } from "@/lib/utils";

export default function InfoBanner({ children }: { icon?: boolean; children: ReactNode }) {
  return (
    <Alert className={cn(NOTE, "border-0")}>
      <AlertDescription className="text-base text-(--ink)">{children}</AlertDescription>
    </Alert>
  );
}
