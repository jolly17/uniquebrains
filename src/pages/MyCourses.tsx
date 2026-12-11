import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { PageContainer } from "@/components/page";

import {
  COURSE_ROW,
  CourseRowActions,
  CourseRowTitle,
  DashboardEmpty,
  DashboardHeader,
  DashboardSection,
  META,
  StatGrid,
} from "@/components/Dashboard";
import NeurodiversityBadges from "@/components/NeurodiversityBadges";
import StarRating from "@/components/StarRating";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { PILL } from "@/lib/styles";
import { getStudentEnrollments, withdrawStudent } from "@/services/enrollmentService";
import { getCourseById } from "@/services/courseService";

type Enrollment = { course_id: string; progress?: number | null };
type Course = {
  id: string;
  title: string;
  description: string;
  instructor_id: string;
  instructorName: string;
  is_self_paced?: boolean;
  session_duration?: number | null;
  meeting_link?: string | null;
  averageRating: number;
  totalRatings: number;
};

const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : "");

export default function MyCourses() {
  const { user, profile, activeStudent } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState<string | null>(null);
  const [asking, setAsking] = useState<Course | null>(null);

  const studentId = activeStudent?.id ?? user?.id;

  useEffect(() => {
    if (!studentId) return;
    let live = true;

    (async () => {
      try {
        const rows: Enrollment[] = await getStudentEnrollments(studentId, !!activeStudent);
        const found: Course[] = await Promise.all(rows.map((e) => getCourseById(e.course_id)));
        if (!live) return;
        setEnrollments(rows);
        setCourses(found);
        setError("");
      } catch (err) {
        console.error("Error fetching enrolled courses:", err);
        if (live) setError("Failed to load your courses");
      } finally {
        if (live) setLoading(false);
      }
    })();

    return () => {
      live = false;
    };
  }, [studentId, activeStudent]);

  const unenroll = async (course: Course) => {
    try {
      setLeaving(course.id);
      if (!enrollments.some((e) => e.course_id === course.id))
        throw new Error("Enrollment not found");
      await withdrawStudent(course.id, studentId ?? "");
      setCourses((all) => all.filter((c) => c.id !== course.id));
      setEnrollments((all) => all.filter((e) => e.course_id !== course.id));
    } catch (err) {
      console.error("Error unenrolling:", err);
      toast.error("Failed to unenroll. Please try again.");
    } finally {
      setLeaving(null);
    }
  };

  if (error) {
    return (
      <PageContainer>
        <p role="alert" className="p-12 text-center text-destructive">
          {error}
        </p>
      </PageContainer>
    );
  }

  if (loading) {
    return (
      <PageContainer>
        <p role="status" className="sr-only">
          Loading your courses...
        </p>
        <div aria-hidden="true">
          <div className="mb-8 flex flex-col gap-3">
            <Skeleton className="h-10 w-full max-w-72" />
            <Skeleton className="h-5 w-full max-w-48" />
          </div>
          <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
          <div className="flex flex-col gap-6">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-40 rounded-3xl" />
            ))}
          </div>
        </div>
      </PageContainer>
    );
  }

  const name = activeStudent ? capitalize(activeStudent.first_name) : "";
  const neuro = activeStudent
    ? activeStudent.neurodiversity_profile
    : profile?.neurodiversity_profile;
  // progress is a rough 0-100 per course, ten points to a session
  const sessionsDone = Math.floor(enrollments.reduce((sum, e) => sum + (e.progress || 0), 0) / 10);

  return (
    <PageContainer>
      <DashboardHeader
        title={activeStudent ? `${name}'s dashboard` : "My learning dashboard"}
        summary={
          <div className="flex flex-col gap-2">
            <p className="m-0 text-muted-foreground">
              {activeStudent
                ? `Learning progress for ${name}`
                : `Welcome back, ${profile?.first_name || "Student"}!`}
            </p>
            <NeurodiversityBadges profile={neuro} size="small" showLabel={false} />
          </div>
        }
        actions={
          <div className="flex flex-wrap gap-3">
            <Button asChild className={PILL}>
              <Link to="/courses">Browse more courses</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/teach/create-course">Create course</Link>
            </Button>
          </div>
        }
      />

      <StatGrid
        big
        stats={[
          [courses.length, "Enrolled courses"],
          [new Set(courses.map((c) => c.instructor_id)).size, "Instructors"],
          [sessionsDone, "Sessions completed"],
        ]}
      />

      <DashboardSection>
        {courses.length ? (
          <div className="flex flex-col gap-6">
            {courses.map((course) => (
              <div key={course.id} className={COURSE_ROW}>
                <div className="min-w-0 flex-1">
                  <CourseRowTitle id={course.id} title={course.title} />
                  <p className="line-clamp-2 text-sm leading-snug break-words text-muted-foreground">
                    {course.description}
                  </p>
                  <div className="my-4 flex flex-col gap-2">
                    <span className={`${META} font-semibold`}>👨‍🏫 {course.instructorName}</span>
                    {!course.is_self_paced && course.session_duration && (
                      <span className={META}>📅 {course.session_duration} min sessions</span>
                    )}
                    {course.is_self_paced && <span className={META}>⏰ Self-paced</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    <StarRating rating={course.averageRating} />
                    <span className={META}>({course.totalRatings} ratings)</span>
                  </div>
                </div>

                <CourseRowActions
                  primary={{ to: `/learn/course/${course.id}/view`, label: "Continue learning" }}
                  chatTo={`/learn/course/${course.id}/view?tab=chat`}
                  meetingLink={course.meeting_link}
                  sessionsTo={`/learn/course/${course.id}/sessions`}
                  remove={{
                    title: "Unenroll",
                    busy: leaving === course.id,
                    onClick: () => setAsking(course),
                  }}
                />
              </div>
            ))}
          </div>
        ) : (
          <DashboardEmpty
            text="You haven't enrolled in any courses yet."
            to="/courses"
            label="Browse courses"
          />
        )}
      </DashboardSection>

      {asking && (
        <ConfirmDialog
          title="Unenroll from this course?"
          confirmLabel="Unenroll"
          onCancel={() => setAsking(null)}
          onConfirm={() => {
            unenroll(asking);
            setAsking(null);
          }}
        >
          <p>You will leave "{asking.title}".</p>
        </ConfirmDialog>
      )}
    </PageContainer>
  );
}
