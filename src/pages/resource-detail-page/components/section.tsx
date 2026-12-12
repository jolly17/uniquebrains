import { type ReactNode } from "react";

import { HEADING } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-10 border-b border-border pb-8 last:mb-0 last:border-0 last:pb-0">
      <h2 className={cn(HEADING, "mb-6")}>{title}</h2>
      {children}
    </section>
  );
}
