import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useCreateHomework } from "@/apis/homework";
import { FormDialog } from "@/components/common/FormDialog";
import { RadioField, TextAreaField, TextField } from "@/components/CourseForm";
import { Form } from "@/components/ui/form";
import { homeworkSchema, type HomeworkValues } from "@/schema/homework";
import { endOfDay, today } from "./utils";

export function CreateHomeworkDialog({
  courseId,
  onClose,
}: {
  courseId: string;
  onClose: () => void;
}) {
  const create = useCreateHomework(courseId);
  const form = useForm<HomeworkValues>({
    resolver: zodResolver(homeworkSchema),
    defaultValues: { title: "", description: "", dueDate: "", submissionType: "text" },
  });

  const submit = form.handleSubmit((v) =>
    create.mutate(
      {
        title: v.title,
        description: v.description,
        due_date: v.dueDate ? endOfDay(v.dueDate) : null,
        submission_type: v.submissionType,
      },
      { onSuccess: onClose },
    ),
  );

  return (
    <FormDialog
      title="New homework"
      submitLabel="Create homework"
      busyLabel="Creating..."
      busy={create.isPending}
      onClose={onClose}
      onSubmit={submit}
    >
      <Form {...form}>
        <TextField name="title" label="Title" />
        <TextAreaField name="description" label="What to do" />
        <TextField
          name="dueDate"
          label="Due date (optional)"
          hint="Due by the end of that day"
          type="date"
          min={today()}
        />
        <RadioField
          name="submissionType"
          label="How students hand it in"
          options={[
            ["text", "Write an answer"],
            ["file", "Upload a file"],
            ["checkmark", "Mark as done"],
          ]}
        />
      </Form>
    </FormDialog>
  );
}
