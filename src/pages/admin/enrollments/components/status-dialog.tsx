import { FormDialog } from "@/components/common/FormDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

import { INFO, STATUSES, TONE } from "../constants";
import type { Enrollment, Status } from "../types";

export function StatusDialog({
  enrollment,
  status,
  onStatusChange,
  busy,
  onClose,
  onSubmit,
}: {
  enrollment: Enrollment;
  status: string;
  onStatusChange: (status: string) => void;
  busy: boolean;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <FormDialog
      title="Change enrollment status"
      busy={busy}
      busyLabel="Updating..."
      submitLabel="Update status"
      submitDisabled={status === enrollment.status}
      onClose={onClose}
      onSubmit={onSubmit}
    >
      <div className={INFO}>
        <strong>Student:</strong> {enrollment.student_name}
        <br />
        <strong>Course:</strong> {enrollment.course_title}
        <br />
        <strong>Current status:</strong>{" "}
        <StatusBadge tone={TONE[enrollment.status ?? ""]}>{enrollment.status}</StatusBadge>
      </div>

      <RadioGroup
        value={status}
        onValueChange={onStatusChange}
        disabled={busy}
        aria-label="New status"
        className="gap-3"
      >
        {(Object.keys(STATUSES) as Status[]).map((s) => (
          <Label
            key={s}
            htmlFor={`status-${s}`}
            className={cn(
              "flex cursor-pointer flex-wrap items-center gap-3 rounded-lg border-2 px-4 py-3 transition-colors",
              status === s
                ? "border-primary bg-primary/10"
                : "border-border bg-card hover:border-primary/50",
            )}
          >
            <RadioGroupItem id={`status-${s}`} value={s} />
            <StatusBadge tone={TONE[s]}>{s}</StatusBadge>
            <span className="min-w-0 text-sm font-normal text-muted-foreground">{STATUSES[s]}</span>
          </Label>
        ))}
      </RadioGroup>
    </FormDialog>
  );
}
