import { useState } from "react";

import { useHomework, useSubmissions } from "@/apis/homework";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import type { Homework, Submission } from "@/services/homeworkService";
import { FileLink } from "./file-link";
import { HomeworkEmpty, HomeworkError, HomeworkSkeleton } from "./states";
import { SubmitDialog } from "./submit-dialog";
import { dueState, formatDate } from "./utils";

export function StudentHomework({ courseId }: { courseId: string }) {
  const { user } = useAuth();
  const homework = useHomework(courseId);
  const submissions = useSubmissions(courseId, user?.id);
  const [handingIn, setHandingIn] = useState<Homework | null>(null);

  const mine = new Map(
    submissions.data?.filter((s) => s.student_id === user?.id).map((s) => [s.homework_id, s]),
  );

  const list = (title: string, items: Homework[], empty: string) => (
    <div className="flex flex-col gap-3">
      <h3 className="text-xl font-bold">{title}</h3>
      {items.length ? (
        <ul className="flex flex-col gap-4">
          {items.map((hw) => (
            <Assignment
              key={hw.id}
              homework={hw}
              submission={mine.get(hw.id)}
              onHandIn={() => setHandingIn(hw)}
            />
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">{empty}</p>
      )}
    </div>
  );

  const body = () => {
    if (homework.data && submissions.data) {
      if (!homework.data.length) {
        return (
          <HomeworkEmpty
            title="No homework yet"
            text="When your instructor adds some, it will show up here."
          />
        );
      }
      return (
        <>
          {list(
            "To do",
            homework.data.filter((hw) => !mine.has(hw.id)),
            "Nothing to do right now.",
          )}
          {list(
            "Done",
            homework.data.filter((hw) => mine.has(hw.id)),
            "Finished homework will show here.",
          )}
        </>
      );
    }
    if (homework.isError || submissions.isError) {
      return (
        <HomeworkError
          onRetry={() => {
            void homework.refetch();
            void submissions.refetch();
          }}
        />
      );
    }
    return <HomeworkSkeleton />;
  };

  return (
    <section className="flex min-w-0 flex-col gap-6">
      <h2 className="text-2xl font-bold">Homework</h2>
      {body()}
      {handingIn && user && (
        <SubmitDialog
          courseId={courseId}
          studentId={user.id}
          homework={handingIn}
          submission={mine.get(handingIn.id)}
          onClose={() => setHandingIn(null)}
        />
      )}
    </section>
  );
}

function Assignment({
  homework,
  submission,
  onHandIn,
}: {
  homework: Homework;
  submission?: Submission;
  onHandIn: () => void;
}) {
  const due = submission ? null : dueState(homework.due_date);
  // a checkmark has nothing to change
  const canRedo = submission?.status !== "graded" && homework.submission_type !== "checkmark";

  return (
    <Card
      asChild
      variant="panel"
      className="flex min-w-0 flex-col items-start gap-3 p-4 shadow-none sm:p-6"
    >
      <li>
        <div className="flex w-full flex-wrap items-start justify-between gap-2">
          <h4 className="min-w-0 text-lg font-semibold break-words">{homework.title}</h4>
          {due === "overdue" && <StatusBadge tone="bad">Overdue</StatusBadge>}
          {due === "soon" && <StatusBadge tone="info">Due soon</StatusBadge>}
        </div>
        <p className="text-sm text-muted-foreground">
          {homework.due_date ? `Due ${formatDate(homework.due_date)}` : "No due date"}
        </p>
        <p className="max-w-full break-words whitespace-pre-wrap">{homework.description}</p>

        {submission && (
          <div className="flex w-full min-w-0 flex-col items-start gap-2 rounded-xl border p-3">
            <p className="text-sm font-semibold">
              You handed this in on {formatDate(submission.submitted_at, true)}
            </p>
            {submission.content && (
              <p className="max-w-full break-words whitespace-pre-wrap">{submission.content}</p>
            )}
            {submission.file_url && <FileLink path={submission.file_url} />}
          </div>
        )}
        {submission?.feedback && (
          <div className="w-full rounded-xl bg-muted p-3">
            <p className="text-sm font-semibold">Feedback from your instructor</p>
            <p className="break-words whitespace-pre-wrap">{submission.feedback}</p>
          </div>
        )}

        {(!submission || canRedo) && (
          <Button type="button" variant={submission ? "outline" : "default"} onClick={onHandIn}>
            {submission
              ? "Hand in again"
              : homework.submission_type === "checkmark"
                ? "Mark as done"
                : "Hand in"}
            <span className="sr-only">: {homework.title}</span>
          </Button>
        )}
      </li>
    </Card>
  );
}
