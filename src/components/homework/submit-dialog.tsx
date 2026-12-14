import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useSubmitHomework } from "@/apis/homework";
import { FormDialog } from "@/components/common/FormDialog";
import { TextAreaField } from "@/components/CourseForm";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { MAX_FILE_MB, workSchemas, type WorkValues } from "@/schema/homework";
import { FILE_TYPES } from "@/schema/resource";
import type { Homework, Submission } from "@/services/homeworkService";

export function SubmitDialog({
  courseId,
  studentId,
  homework,
  submission,
  onClose,
}: {
  courseId: string;
  studentId: string;
  homework: Homework;
  submission?: Submission;
  onClose: () => void;
}) {
  const type = homework.submission_type;
  const hand = useSubmitHomework(courseId, studentId);
  const form = useForm<WorkValues>({
    resolver: zodResolver(workSchemas[type]),
    defaultValues: { content: submission?.content ?? "", file: null },
  });

  const submit = form.handleSubmit(({ content, file }) =>
    hand.mutate(
      {
        homeworkId: homework.id,
        content: type === "text" ? content : undefined,
        file: type === "file" ? (file ?? undefined) : undefined,
      },
      { onSuccess: onClose },
    ),
  );

  return (
    <FormDialog
      title={homework.title}
      description={homework.description}
      submitLabel={type === "checkmark" ? "Mark as done" : "Hand in"}
      busyLabel="Sending..."
      busy={hand.isPending}
      onClose={onClose}
      onSubmit={submit}
    >
      <Form {...form}>
        {type === "text" && <TextAreaField name="content" label="Your answer" />}
        {type === "file" && (
          <FormField
            control={form.control}
            name="file"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Your file</FormLabel>
                <FormControl>
                  <Input
                    ref={field.ref}
                    name={field.name}
                    onBlur={field.onBlur}
                    type="file"
                    accept={FILE_TYPES.join(",")}
                    className="h-auto py-2"
                    onChange={(e) => field.onChange(e.target.files?.[0] ?? null)}
                  />
                </FormControl>
                <FormDescription>
                  PDF, Word, text, image, audio or video. Up to {MAX_FILE_MB}MB.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
      </Form>
    </FormDialog>
  );
}
