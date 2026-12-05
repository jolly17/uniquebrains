import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { DashboardEmpty } from "@/components/Dashboard";
import InfoBanner from "@/components/InfoBanner";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { BTN_PRIMARY, BTN_SECONDARY, BTN_SM } from "@/lib/styles";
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
    if (
      !confirm(
        `Are you sure you want to remove ${name} from this course? This action cannot be undone.`,
      )
    )
      return;
    try {
      await withdrawStudent(courseId, s.id);
      setStudents((all) => all.filter((x) => x.id !== s.id));
      alert(`${name} has been removed from the course.`);
    } catch (err) {
      console.error("Error removing student:", err);
      alert("Failed to remove student. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="py-4">
        <p role="status" className="sr-only">
          Loading students...
        </p>
        <div aria-hidden="true" className="mt-8">
          <div className="mb-6 flex items-center justify-between max-md:flex-col max-md:items-start max-md:gap-4">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-10 w-80 max-md:w-full" />
          </div>
          <div className="flex flex-col gap-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-6 rounded-xl border border-(--border-color) bg-white p-6 max-md:flex-col max-md:items-start dark:bg-[#1f2937]"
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
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 p-8 text-center text-[#ef4444]">
          <p className="text-[18px] text-[#dc2626]">{error}</p>
          <button type="button" onClick={load} className={cn(BTN_PRIMARY, "mt-4")}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-4">
      <div className="mt-8">
        <div className="mb-6 flex items-center justify-between max-md:flex-col max-md:items-start max-md:gap-4">
          <h2 className="mb-4 text-[1.5rem] font-bold text-(--text-primary)">
            {group ? "👥 Enrolled Students" : "👤 Individual Students"}
          </h2>
          <InfoBanner>
            ℹ️{" "}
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
                className="flex items-center justify-between gap-6 rounded-xl border border-(--border-color) bg-white p-6 hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)] max-md:flex-col max-md:items-start dark:bg-[#1f2937]"
              >
                <div className="mb-6 flex flex-1 gap-4">
                  <div className="mb-2 text-[1.125rem] font-semibold text-(--text-primary)">
                    👤 {s.first_name} {s.last_name}
                  </div>
                  {s.neurodiversity_profile.length > 0 && (
                    // the leaked centring rule puts the badges mid-row on wide screens
                    <div className="mx-auto mb-0 flex max-w-[800px] flex-wrap gap-2">
                      {s.neurodiversity_profile.map((need) => (
                        <span
                          key={need}
                          className="inline-block rounded-2xl bg-[#dbeafe] px-3 py-1 text-[0.875rem] font-medium text-[#1e40af] uppercase"
                        >
                          🧩 {need}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-2 text-[0.875rem] text-(--text-secondary)">
                    <span className="italic">
                      Enrolled:{" "}
                      {new Date(s.enrolledAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 max-md:w-full max-md:flex-col">
                  <button
                    type="button"
                    onClick={() => remove(s)}
                    className={cn(BTN_SECONDARY, BTN_SM, "max-md:flex-1")}
                  >
                    Remove from Course
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <DashboardEmpty text="No students enrolled yet. Share your course link to get students!" />
        )}
      </div>
    </div>
  );
}
