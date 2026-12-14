import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useSaveFeedback } from "@/apis/homework";
import { TextAreaField } from "@/components/CourseForm";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { feedbackSchema, type FeedbackValues } from "@/schema/homework";
import type { Submission } from "@/services/homeworkService";
import { FileLink } from "./file-link";
import { formatDate } from "./utils";

export function SubmissionReview({
  courseId,
  submission,
  name,
}: {
  courseId: string;
  submission: Submission;
  name: string;
}) {
  const [editing, setEditing] = useState(false);
  const save = useSaveFeedback(courseId);
  const form = useForm<FeedbackValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: { feedback: "" },
  });

  const edit = () => {
    form.reset({ feedback: submission.feedback ?? "" });
    setEditing(true);
  };
  const submit = form.handleSubmit(({ feedback }) =>
    save.mutate({ id: submission.id, feedback }, { onSuccess: () => setEditing(false) }),
  );

  return (
    <li className="flex min-w-0 flex-col items-start gap-3 rounded-xl border p-4">
      <div>
        <h4 className="font-semibold break-words">{name}</h4>
        <p className="text-sm text-muted-foreground">
          Handed in {formatDate(submission.submitted_at, true)}
        </p>
      </div>
      {submission.content && (
        <p className="max-w-full break-words whitespace-pre-wrap">{submission.content}</p>
      )}
      {submission.file_url && <FileLink path={submission.file_url} />}
      {!submission.content && !submission.file_url && <p>Marked as done</p>}

      {editing ? (
        <Form {...form}>
          <form onSubmit={submit} className="flex w-full flex-col gap-3">
            <TextAreaField name="feedback" label={`Feedback for ${name}`} autoFocus />
            <p className="text-sm text-muted-foreground">
              After you send feedback, the student can't hand this in again.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" isLoading={save.isPending}>
                Send feedback
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(false)}
                disabled={save.isPending}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Form>
      ) : (
        <>
          {submission.feedback && (
            <div className="w-full rounded-xl bg-muted p-3">
              <p className="text-sm font-semibold">Your feedback</p>
              <p className="break-words whitespace-pre-wrap">{submission.feedback}</p>
            </div>
          )}
          <Button type="button" variant="outline" onClick={edit}>
            {submission.feedback ? "Edit feedback" : "Write feedback"}
            <span className="sr-only">for {name}</span>
          </Button>
        </>
      )}
    </li>
  );
}
