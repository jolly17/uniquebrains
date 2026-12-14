import { type ReactNode } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/context/AuthContext";
import { formatPrice, requestExpiry } from "@/lib/pricing";
import { Card } from "@/components/ui/card";

import { PERKS } from "../constants";
import { type Course } from "../types";

export function EnrollSidebar({
  course,
  courseId,
  enrolled,
  requestedAt,
  isInstructor,
  isFull,
  enrollButton,
  withdrawing,
  showSuccess,
  onUnenroll,
  onDelete,
  onDismissSuccess,
}: {
  course: Course;
  courseId: string;
  enrolled: boolean;
  // set while a paid place is waiting to be confirmed
  requestedAt?: string;
  isInstructor: boolean;
  isFull: boolean;
  enrollButton: ReactNode;
  withdrawing: boolean;
  showSuccess: boolean;
  onUnenroll: () => void;
  onDelete: () => void;
  onDismissSuccess: () => void;
}) {
  const { activeStudent } = useAuth();
  const limit = course.enrollmentLimit;
  const current = course.currentEnrollment ?? 0;
  const spotsLeft = limit ? limit - current : null;

  return (
    <Card
      variant="panel"
      asChild
      className="flex flex-col gap-5 p-5 sm:p-7 lg:sticky lg:top-[var(--site-header-clearance)]"
    >
      <aside>
        <div className="flex flex-col gap-1">
          <div className="text-4xl font-extrabold tracking-tight">
            {formatPrice(course.price, course.currency)}
          </div>
          {course.price > 0 && (
            <p className="text-base text-muted-foreground">
              Payment is arranged directly with the instructor
            </p>
          )}
        </div>

        {!!limit && (
          <div className="flex flex-col gap-2">
            <Progress value={(current / limit) * 100} className="h-2.5 bg-muted" />
            <p className="text-base text-muted-foreground">
              {current} / {limit} students enrolled{" "}
              {!isFull && spotsLeft !== null && spotsLeft <= 5 && (
                <strong className="text-foreground">Only {spotsLeft} spots left!</strong>
              )}
            </p>
          </div>
        )}

        {isInstructor ? (
          <div className="flex flex-col items-start gap-3">
            <Button asChild size="pill">
              <Link to={`/teach/course/${courseId}/manage`}>Manage course</Link>
            </Button>
            <Button type="button" variant="link" onClick={onDelete}>
              Delete course
            </Button>
          </div>
        ) : enrolled ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-xl font-bold">Enrolled</p>
            <Button
              variant="outline"
              size="pill"
              className="border-2 border-edge"
              onClick={onUnenroll}
              disabled={withdrawing}
            >
              {withdrawing ? "Unenrolling..." : "Unenroll"}
            </Button>
          </div>
        ) : requestedAt ? (
          <div role="status" className="flex flex-col items-start gap-3">
            <p className="text-xl font-bold">Payment pending</p>
            {course.paymentInstructions && (
              <div className="w-full rounded-2xl border-2 border-edge bg-courses p-4">
                <strong>How to pay</strong>
                <p className="break-words whitespace-pre-wrap">{course.paymentInstructions}</p>
              </div>
            )}
            <p className="text-base text-muted-foreground">
              Your request is cancelled on {requestExpiry(requestedAt)} unless the instructor
              confirms your payment.
            </p>
            <Button
              variant="outline"
              size="pill"
              className="border-2 border-edge"
              onClick={onUnenroll}
              disabled={withdrawing}
            >
              {withdrawing ? "Cancelling..." : "Cancel request"}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-start">{enrollButton}</div>
        )}

        {showSuccess && enrolled && (
          <div
            role="status"
            className="flex flex-col gap-3 rounded-2xl border-2 border-edge bg-courses p-4"
          >
            <strong className="text-lg">Enrollment successful!</strong>
            <span className="text-base leading-relaxed">
              {activeStudent
                ? `${activeStudent.first_name} has been enrolled`
                : "You have been enrolled"}{" "}
              in <strong>{course.title}</strong>. You can now access the course materials and join
              sessions.
            </span>
            <div className="flex flex-wrap items-center gap-5">
              <Button asChild size="pill">
                <Link to="/courses/my-courses">View my courses</Link>
              </Button>
              <Button type="button" variant="link" onClick={onDismissSuccess}>
                Continue browsing
              </Button>
            </div>
          </div>
        )}

        <ul className="flex list-none flex-col gap-2 border-t border-border pt-5 pl-0 text-lg text-muted-foreground">
          {PERKS.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </aside>
    </Card>
  );
}
