import { type ReactNode } from "react";

import { CARD } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function Gate({ title, text, action }: { title: string; text: string; action: ReactNode }) {
  return (
    <div className={cn(CARD, "flex max-w-xl flex-col items-start gap-3 p-6")}>
      <strong className="text-xl">{title}</strong>
      <p className="text-lg text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}
