import type { UseFormReturn } from "react-hook-form";

import type { Session } from "@/apis/teaching";
import { TextField } from "@/components/CourseForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { CARD } from "@/lib/styles";
import { cn } from "@/lib/utils";
import type { SessionEditValues } from "@/schema/session";

export function SessionCard({
  session: s,
  studentCount,
  meetingLink,
  editing,
  editForm,
  saving,
  onSave,
  onCancel,
  onEdit,
  onDelete,
}: {
  session: Session;
  studentCount: number;
  meetingLink?: string | null;
  editing: boolean;
  editForm: UseFormReturn<SessionEditValues>;
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const at = new Date(s.session_date);
  return (
    <div className={cn(CARD, "flex flex-col gap-4 p-4 shadow-none md:flex-row md:gap-6")}>
      <div className="flex flex-col items-center justify-center gap-1 rounded-xl bg-muted p-3 md:w-36 md:shrink-0">
        <div className="text-center font-semibold">
          {at.toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
          })}
        </div>
        <div className="text-sm text-muted-foreground">
          {at.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          })}
        </div>
        <div className="mt-1 text-sm font-medium text-primary">👥 {studentCount} students</div>
      </div>

      <div className="flex min-w-0 flex-1 items-center">
        {editing ? (
          <Form {...editForm}>
            <div className="flex w-full flex-col gap-4">
              <TextField
                name="title"
                placeholder="Enter session topic..."
                aria-label="Session topic"
                autoFocus
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <TextField name="date" type="date" aria-label="Date" />
                <TextField name="time" type="time" aria-label="Time" />
                <TextField
                  name="duration"
                  type="number"
                  placeholder="Duration (min)"
                  aria-label="Duration in minutes"
                  min="15"
                  step="15"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={onSave}
                  isLoading={saving}
                  className="flex-1 sm:flex-none"
                >
                  Save
                </Button>
                <Button
                  type="button"
                  onClick={onCancel}
                  variant="outline"
                  className="flex-1 sm:flex-none"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </Form>
        ) : (
          <div className="flex w-full flex-col gap-4 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
              {s.title?.trim() ? (
                <>
                  <div className="font-medium break-words">{s.title}</div>
                  <Badge variant="secondary">✓ Ready</Badge>
                </>
              ) : (
                <>
                  <div className="text-muted-foreground italic">No topic set yet</div>
                  <Badge variant="outline">⚠ Pending</Badge>
                </>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {meetingLink && (
                <Button asChild>
                  <a href={meetingLink} target="_blank" rel="noopener noreferrer">
                    Join meeting
                  </a>
                </Button>
              )}
              <Button type="button" onClick={onEdit} variant="outline">
                {s.title ? "Edit" : "Set details"}
              </Button>
              <Button type="button" onClick={onDelete} variant="destructive">
                Delete
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
