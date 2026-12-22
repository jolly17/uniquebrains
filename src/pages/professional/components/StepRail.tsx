import { Check } from "lucide-react";
import { cn } from "cn";

export type WizardStep = 1 | 2 | 3;

const STEPS: { step: WizardStep; label: string }[] = [
  { step: 1, label: "Practice" },
  { step: 2, label: "Credentials" },
  { step: 3, label: "Link to it" },
];

export function StepRail({
  current,
  onSelect,
}: {
  current: WizardStep;
  onSelect?: (step: WizardStep) => void;
}) {
  return (
    <nav aria-label="Application steps" className="mb-6">
      <ol className="flex items-center">
        {STEPS.map(({ step, label }, index) => {
          const done = step < current;
          const active = step === current;
          const clickable = done && !!onSelect;

          return (
            <li
              key={step}
              className={cn("flex items-center", index < STEPS.length - 1 && "flex-1")}
            >
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onSelect(step)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2 text-left text-sm font-medium transition-colors",
                  clickable ? "cursor-pointer hover:text-foreground" : "cursor-default",
                  active && "font-bold text-foreground",
                  done && "text-success",
                  !active && !done && "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
                    active && "border-edge bg-primary text-primary-foreground",
                    done && "border-success bg-success/15 text-success",
                    !active && !done && "border-border bg-muted text-muted-foreground",
                  )}
                >
                  {done ? <Check className="size-3.5" aria-hidden="true" /> : step}
                </span>
                <span className="whitespace-nowrap">{label}</span>
              </button>

              {index < STEPS.length - 1 && (
                <div
                  aria-hidden="true"
                  className={cn(
                    "mx-3 h-0.5 flex-1 transition-colors",
                    step < current ? "bg-success" : "bg-border",
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
