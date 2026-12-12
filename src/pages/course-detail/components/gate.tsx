import { type ReactNode } from "react";

import { Card } from "@/components/ui/card";

export function Gate({ title, text, action }: { title: string; text: string; action: ReactNode }) {
  return (
    <Card variant="panel" className="flex max-w-xl flex-col items-start gap-3 p-6">
      <strong className="text-xl">{title}</strong>
      <p className="text-lg text-muted-foreground">{text}</p>
      {action}
    </Card>
  );
}
