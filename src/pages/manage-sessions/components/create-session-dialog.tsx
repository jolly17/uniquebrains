import type { UseFormReturn } from "react-hook-form";

import { FIELD_GRID, TextField, TimeField } from "@/components/CourseForm";
import InfoBanner from "@/components/InfoBanner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import type { NewSessionValues } from "@/schema/session";
import { isoDay } from "../utils";

export function CreateSessionDialog({
  open,
  onOpenChange,
  form,
  onCreate,
  saving,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: UseFormReturn<NewSessionValues>;
  onCreate: () => void;
  saving: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create new session</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          <Form {...form}>
            <div className={FIELD_GRID}>
              <TextField
                name="date"
                label="Date *"
                hint="Prefilled based on course schedule"
                type="date"
                min={isoDay(new Date())}
              />
              <TimeField name="time" label="Time *" hint="Prefilled from course schedule" />
            </div>

            <TextField
              name="topic"
              label="Session topic (optional)"
              placeholder="e.g., Review scales and introduce new piece"
            />
          </Form>

          <InfoBanner icon>
            This session will be visible to all enrolled students. Meeting link will use the course
            default.
          </InfoBanner>
        </div>

        <DialogFooter className="max-sm:flex-col-reverse">
          <Button type="button" onClick={() => onOpenChange(false)} variant="outline">
            Cancel
          </Button>
          <Button type="button" onClick={onCreate} isLoading={saving}>
            Create session
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
