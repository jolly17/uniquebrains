import { ChevronDown, Plus } from "lucide-react";
import { useState } from "react";

import { useDeleteHomework, useHomework, useSubmissions } from "@/apis/homework";
import { useCourseEnrollments } from "@/apis/teaching";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useAuth } from "@/context/AuthContext";
import type { Homework, Submission } from "@/services/homeworkService";
import { CreateHomeworkDialog } from "./create-homework-dialog";
import { HomeworkEmpty, HomeworkError, HomeworkSkeleton } from "./states";
import { SubmissionReview } from "./submission-review";
import { formatDate } from "./utils";

export function InstructorHomework({ courseId }: { courseId: string }) {
  const { user } = useAuth();
  const homework = useHomework(courseId);
  const submissions = useSubmissions(courseId, user?.id);
  const enrollments = useCourseEnrollments(courseId, user?.id);
  const remove = useDeleteHomework(courseId);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Homework | null>(null);

  const names = new Map(
    enrollments.data?.map(({ profiles: p }) => [
      p?.id,
      [p?.first_name, p?.last_name].filter(Boolean).join(" "),
    ]),
  );
  const nameOf = (id: string) => names.get(id) || "Student";

  const body = () => {
    if (homework.data && submissions.data && !enrollments.isPending) {
      if (!homework.data.length) {
        return (
          <HomeworkEmpty
            title="No homework yet"
            text="Create the first one and your students will see it here."
          />
        );
      }
      return (
        <ul className="flex flex-col gap-4">
          {homework.data.map((hw) => (
            <Assignment
              key={hw.id}
              courseId={courseId}
              homework={hw}
              submissions={submissions.data.filter((s) => s.homework_id === hw.id)}
              nameOf={nameOf}
              onDelete={() => setDeleting(hw)}
            />
          ))}
        </ul>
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
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Homework</h2>
        <Button type="button" onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" />
          New homework
        </Button>
      </div>

      {body()}

      {creating && <CreateHomeworkDialog courseId={courseId} onClose={() => setCreating(false)} />}
      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.title}"?`}
          busy={remove.isPending}
          onCancel={() => setDeleting(null)}
          onConfirm={() => remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
        >
          <p>Everything students handed in for it is deleted too. This can't be undone.</p>
        </ConfirmDialog>
      )}
    </section>
  );
}

function Assignment({
  courseId,
  homework,
  submissions,
  nameOf,
  onDelete,
}: {
  courseId: string;
  homework: Homework;
  submissions: Submission[];
  nameOf: (id: string) => string;
  onDelete: () => void;
}) {
  const count = submissions.length;
  return (
    <Card asChild variant="panel" className="flex min-w-0 flex-col gap-3 p-4 shadow-none sm:p-6">
      <li>
        <Collapsible className="flex flex-col gap-3">
          <div>
            <h3 className="text-lg font-semibold break-words">{homework.title}</h3>
            <p className="text-sm text-muted-foreground">
              {homework.due_date ? `Due ${formatDate(homework.due_date)}` : "No due date"}
              {" · "}
              {count} handed in
            </p>
          </div>
          <p className="break-words whitespace-pre-wrap">{homework.description}</p>
          <div className="flex flex-wrap gap-2">
            {count > 0 && (
              <CollapsibleTrigger asChild>
                <Button type="button" variant="outline" className="group">
                  Submissions
                  <span className="sr-only">for {homework.title}</span>
                  <ChevronDown aria-hidden="true" className="group-data-[state=open]:rotate-180" />
                </Button>
              </CollapsibleTrigger>
            )}
            <Button type="button" variant="ghost" onClick={onDelete}>
              Delete
              <span className="sr-only">{homework.title}</span>
            </Button>
          </div>
          <CollapsibleContent>
            <ul className="flex flex-col gap-3">
              {submissions.map((s) => (
                <SubmissionReview
                  key={s.id}
                  courseId={courseId}
                  submission={s}
                  name={nameOf(s.student_id)}
                />
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      </li>
    </Card>
  );
}
