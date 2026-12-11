import type { ReactNode } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string };

// fieldset of checkbox cards, with an optional legend and hint
export function CheckboxGrid({
  name,
  legend,
  hint,
  options,
  selected,
  onToggle,
  className,
}: {
  name: string;
  legend?: string;
  hint?: ReactNode;
  options: Option[];
  selected: string[];
  onToggle: (value: string) => void;
  className?: string;
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      {legend && <legend className="mb-2 text-sm leading-none font-medium">{legend}</legend>}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2", className)}>
        {options.map((o) => (
          <Label
            key={o.value}
            htmlFor={`${name}-${o.value}`}
            className="min-h-11 min-w-0 cursor-pointer gap-3 rounded-xl border border-border bg-card p-3 text-base font-medium break-words hover:bg-muted"
          >
            <Checkbox
              id={`${name}-${o.value}`}
              checked={selected.includes(o.value)}
              onCheckedChange={() => onToggle(o.value)}
            />
            {o.label}
          </Label>
        ))}
      </div>
    </fieldset>
  );
}
