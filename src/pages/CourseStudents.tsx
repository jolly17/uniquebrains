import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DashboardEmpty } from "@/components/Dashboard";
import InfoBanner from "@/components/InfoBanner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { CARD } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { getCourseEnrollments, withdrawStudent } from "@/services/enrollmentService";

type Student = {
  id: string;
  first_name?: string;
  last_name?: string;
  neurodiversity_profile: string[];
  enrolledAt: string;
};
type Enrollment = {
  enrolled_at: string;
  profiles?: {
    id: string;
    first_name?: string;
    last_name?: string;
    neurodiversity_profile?: string[] | null;
  } | null;
};

export default function CourseStudents({
  course,
}: {
  course?: { course_type?: string | null } | null;
}) {
  const { courseId = "" } = useParams();
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<Student | null>(null);
  const group = course?.course_type === "group";

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const rows: Enrollment[] = await getCourseEnrollments(courseId, user.id);
      setStudents(
        rows.flatMap((e) =>
          e.profiles?.id
            ? [
                {
                  ...e.profiles,
                  neurodiversity_profile: e.profiles.neurodiversity_profile || [],
                  enrolledAt: e.enrolled_at,
                },
              ]
            : [],
        ),
      );
    } catch (err) {
      console.error("Error fetching enrolled students:", err);
      setError("Failed to load enrolled students");
    } finally {
      setLoading(false);
    }
  }, [courseId, user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (courseId) load();
  }, [courseId, load]);

  const remove = async (s: Student) => {
    const name = `${s.first_name} ${s.last_name}`;
    try {
      await withdrawStudent(courseId, s.id);
      setStudents((all) => all.filter((x) => x.id !== s.id));
      toast.success(`${name} has been removed from the course`);
    } catch (err) {
      console.error("Error removing student:", err);
      toast.error("Failed to remove student. Please try again.");
    }
  };

  if (loading) {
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
              <div
                key={i}
                className={cn(CARD, "flex flex-col gap-4 p-4 shadow-none sm:flex-row sm:items-center sm:justify-between sm:p-6")}
              >
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-9 w-40" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-4">
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 p-8 text-center text-destructive">
          <p className="text-lg">{error}</p>
          <Button type="button" onClick={load} className="mt-4">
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

      {students.length > 0 ? (
        <div className="flex flex-col gap-4">
          {students.map((s) => (
            <div
              key={s.id}
              className={cn(
                CARD,
                "flex flex-col gap-4 p-4 shadow-none sm:flex-row sm:items-center sm:justify-between sm:p-6",
              )}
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
            </div>
          ))}
        </div>
      ) : (
        <DashboardEmpty text="No students enrolled yet. Share your course link to get students!" />
      )}

      {removing && (
        <ConfirmDialog
          title={`Remove ${removing.first_name} ${removing.last_name} from this course?`}
          confirmLabel="Remove"
          onCancel={() => setRemoving(null)}
          onConfirm={() => {
            remove(removing);
            setRemoving(null);
          }}
        >
          <p>This can't be undone.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
