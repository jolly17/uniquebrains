import { useState } from "react";
import { useParams } from "react-router-dom";

import {
  useConfirmPayment,
  useCourseEnrollments,
  useRemoveStudent,
  type Enrollment,
} from "@/apis/teaching";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DashboardEmpty } from "@/components/Dashboard";
import InfoBanner from "@/components/InfoBanner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { requestExpiry } from "@/lib/pricing";
import { Card } from "@/components/ui/card";

type Student = {
  id: string;
  first_name?: string;
  last_name?: string;
  neurodiversity_profile: string[];
  enrolledAt: string;
  pending: boolean;
};
const toStudents = (rows: Enrollment[]): Student[] =>
  rows.flatMap((e) =>
    e.profiles?.id
      ? [
          {
            ...e.profiles,
            neurodiversity_profile: e.profiles.neurodiversity_profile || [],
            enrolledAt: e.enrolled_at,
            pending: e.status === "pending",
          },
        ]
      : [],
  );

export default function CourseStudents({
  course,
}: {
  course?: { course_type?: string | null } | null;
}) {
  const { courseId = "" } = useParams();
  const { user } = useAuth();
  const [removing, setRemoving] = useState<Student | null>(null);
  const group = course?.course_type === "group";
  const { data, isPending, refetch } = useCourseEnrollments(courseId, user?.id);
  const removal = useRemoveStudent(courseId, user?.id);
  const confirm = useConfirmPayment(courseId);
  const everyone = toStudents(data ?? []);
  const requests = everyone.filter((s) => s.pending);
  const students = everyone.filter((s) => !s.pending);

  if (isPending) {
    return (
      <div className="py-4">
        <p role="status" className="sr-only">
          Loading students...
        </p>
        <div aria-hidden="true" className="mt-8">
          <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-10 w-full md:w-80" />
          </div>
          <div className="flex flex-col gap-4">
            {[0, 1, 2].map((i) => (
              <Card
                variant="panel"
                key={i}
                className="flex flex-col gap-4 p-4 shadow-none sm:flex-row sm:items-center sm:justify-between sm:p-6"
              >
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-9 w-40" />
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-4">
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 p-8 text-center text-destructive">
          <p className="text-lg">Failed to load enrolled students</p>
          <Button type="button" onClick={() => refetch()} className="mt-4">
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-4">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h2 className="text-2xl font-bold">
          {group ? "👥 Enrolled students" : "👤 Individual students"}
        </h2>
        <InfoBanner>
          {group
            ? "All students attend the same group sessions together"
            : "Each student has their own schedule and individual sessions"}
        </InfoBanner>
      </div>

      {requests.length > 0 && (
        <section className="mb-8 flex flex-col gap-4">
          <h3 className="text-xl font-bold">Payment pending</h3>
          {requests.map((s) => (
            <Card
              variant="panel"
              key={s.id}
              className="flex flex-col gap-4 p-4 shadow-none sm:flex-row sm:items-center sm:justify-between sm:p-6"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="text-lg font-semibold break-words">
                  👤 {s.first_name} {s.last_name}
                </div>
                <div className="text-sm text-muted-foreground italic">
                  Cancels on {requestExpiry(s.enrolledAt)} if not confirmed
                </div>
              </div>
              <div className="flex flex-wrap gap-2 sm:shrink-0">
                <Button
                  type="button"
                  onClick={() =>
                    confirm.mutate({ id: s.id, name: `${s.first_name} ${s.last_name}` })
                  }
                  isLoading={confirm.isPending && confirm.variables?.id === s.id}
                >
                  Confirm payment
                </Button>
                <Button type="button" variant="outline" onClick={() => setRemoving(s)}>
                  Decline
                </Button>
              </div>
            </Card>
          ))}
        </section>
      )}

      {students.length > 0 ? (
        <div className="flex flex-col gap-4">
          {students.map((s) => (
            <Card
              variant="panel"
              key={s.id}
              className="flex flex-col gap-4 p-4 shadow-none sm:flex-row sm:items-center sm:justify-between sm:p-6"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="text-lg font-semibold break-words">
                  👤 {s.first_name} {s.last_name}
                </div>
                {s.neurodiversity_profile.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {s.neurodiversity_profile.map((need) => (
                      <Badge key={need} variant="secondary">
                        🧩 {need}
                      </Badge>
                    ))}
                  </div>
                )}
                <div className="text-sm text-muted-foreground italic">
                  Enrolled:{" "}
                  {new Date(s.enrolledAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
              </div>

              <Button
                type="button"
                onClick={() => setRemoving(s)}
                variant="outline"
                className="sm:shrink-0"
              >
                Remove from course
              </Button>
            </Card>
          ))}
        </div>
      ) : requests.length ? null : (
        <DashboardEmpty text="No students enrolled yet. Share your course link to get students!" />
      )}

      {removing && (
        <ConfirmDialog
          title={
            removing.pending
              ? `Decline ${removing.first_name} ${removing.last_name}'s request?`
              : `Remove ${removing.first_name} ${removing.last_name} from this course?`
          }
          confirmLabel={removing.pending ? "Decline" : "Remove"}
          onCancel={() => setRemoving(null)}
          onConfirm={() => {
            removal.mutate({
              id: removing.id,
              name: `${removing.first_name} ${removing.last_name}`,
              declined: removing.pending,
            });
            setRemoving(null);
          }}
        >
          <p>
            {removing.pending
              ? "Their place is released. If they've already paid, sort out a refund with them."
              : "This can't be undone."}
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
