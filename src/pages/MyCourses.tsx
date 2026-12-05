import { CalendarBlank, ChalkboardTeacher, Clock } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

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
import PortalSwitcher from "@/components/PortalSwitcher";
import StarRating from "@/components/StarRating";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

import { confirm } from "@/components/confirm";
import { Button } from "@/components/ui/button";
import { BTN_LIP } from "@/lib/styles";
import { Skeleton } from "@/components/ui/skeleton";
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
  const { user, profile, activeStudent, availablePortals } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState<string | null>(null);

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
    const ok = await confirm({
      title: `Are you sure you want to unenroll from "${course.title}"?`,
      confirmLabel: "Unenroll",
      destructive: true,
    });
    if (!ok) return;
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

  if (loading || error) {
    return (
      <div className="mt-8 flex flex-col gap-6">
        {error ? (
          <p className="text-(--muted-ink)">{error}</p>
        ) : (
          <>
            <p className="sr-only" role="status">
              Loading your courses...
            </p>
            <Skeleton className="h-12 w-72" />
            <Skeleton className="h-32 rounded-2xl" />
            <Skeleton className="h-40 rounded-2xl" />
          </>
        )}
      </div>
    );
  }

  const name = activeStudent ? capitalize(activeStudent.first_name) : "";
  const neuro = activeStudent
    ? activeStudent.neurodiversity_profile
    : profile?.neurodiversity_profile;
  // progress is a rough 0-100 per course, ten points to a session
  const sessionsDone = Math.floor(enrollments.reduce((sum, e) => sum + (e.progress || 0), 0) / 10);

  return (
    <div>
      <PortalSwitcher />

      <DashboardHeader
        title={activeStudent ? `${name}'s Dashboard` : "My Learning Dashboard"}
        summary={
          <div className="flex flex-col gap-2">
            <p className="m-0 text-(--muted-ink)">
              {activeStudent
                ? `Learning progress for ${name}`
                : `Welcome back, ${profile?.first_name || "Student"}`}
            </p>
            <NeurodiversityBadges profile={neuro} size="small" showLabel={false} />
          </div>
        }
        actions={
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className={BTN_LIP.default}>
              <Link to="/courses">Browse More Courses</Link>
            </Button>
            {availablePortals?.includes("teach") && (
              <Button asChild size="lg" variant="outline" className={BTN_LIP.outline}>
                <Link to="/teach/create-course">Create Course</Link>
              </Button>
            )}
          </div>
        }
      />

      <StatGrid
        big
        stats={[
          [courses.length, "Enrolled Courses"],
          [new Set(courses.map((c) => c.instructor_id)).size, "Instructors"],
          [sessionsDone, "Sessions Completed"],
        ]}
      />

      <DashboardSection>
        {courses.length ? (
          <div className="flex flex-col gap-4">
            {courses.map((course) => (
              <div key={course.id} className={COURSE_ROW}>
                <div className="min-w-0 flex-1">
                  <CourseRowTitle id={course.id} title={course.title} />
                  <p className="line-clamp-2 text-base leading-normal text-(--muted-ink)">
                    {course.description}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
                    <span className={`${META} flex items-center gap-2 font-semibold`}>
                      <ChalkboardTeacher aria-hidden="true" weight="duotone" size={20} />
                      {course.instructorName}
                    </span>
                    {!course.is_self_paced && course.session_duration && (
                      <span className={`${META} flex items-center gap-2`}>
                        <CalendarBlank aria-hidden="true" weight="duotone" size={20} />
                        {course.session_duration} min sessions
                      </span>
                    )}
                    {course.is_self_paced && (
                      <span className={`${META} flex items-center gap-2`}>
                        <Clock aria-hidden="true" weight="duotone" size={20} />
                        Self-paced
                      </span>
                    )}
                    <span className={`${META} flex items-center gap-2`}>
                      <StarRating rating={course.averageRating} size="small" />(
                      {course.totalRatings} ratings)
                    </span>
                  </div>
                </div>

                <CourseRowActions
                  primary={{ to: `/learn/course/${course.id}/view`, label: "Continue Learning" }}
                  chatTo={`/learn/course/${course.id}/view?tab=chat`}
                  meetingLink={course.meeting_link}
                  sessionsTo={`/learn/course/${course.id}/sessions`}
                  remove={{
                    title: "Unenroll",
                    busy: leaving === course.id,
                    onClick: () => unenroll(course),
                  }}
                />
              </div>
            ))}
          </div>
        ) : (
          <DashboardEmpty
            text="You haven't enrolled in any courses yet."
            to="/courses"
            label="Browse Courses"
          />
        )}
      </DashboardSection>
    </div>
  );
}
