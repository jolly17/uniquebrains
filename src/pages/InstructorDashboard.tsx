import { CalendarBlank, CheckCircle, Clock, PencilSimple, UsersThree } from "@phosphor-icons/react";
import { useCallback, useEffect, useState } from "react";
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
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

import { confirm } from "@/components/confirm";
import { Button } from "@/components/ui/button";
import { BTN_LIP, NOTE } from "@/lib/styles";
import { Skeleton } from "@/components/ui/skeleton";
import { deleteCourse, getInstructorCourses } from "@/services/courseService";
import { getEnrollmentStats } from "@/services/enrollmentService";
import { getCourseSessions } from "@/services/sessionService";

type Course = {
  id: string;
  title: string;
  description?: string | null;
  enrollment_limit?: number | null;
  is_self_paced?: boolean;
  session_duration?: number | null;
  is_published?: boolean;
  meeting_link?: string | null;
};
type Stats = {
  activeEnrollments?: number;
  enrollmentsByCourse?: Record<string, { active?: number }>;
};

const clip = (text?: string | null) =>
  text && text.length > 150 ? `${text.slice(0, 150)}...` : text;

export default function InstructorDashboard() {
  const { user, profile } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [sessionsDone, setSessionsDone] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      setError("");
      const [courseList, enrollStats] = await Promise.all([
        getInstructorCourses(user.id),
        getEnrollmentStats(user.id),
      ]);
      const mine: Course[] = courseList || [];
      setCourses(mine);
      setStats(enrollStats);

      // sessions already in the past, summed over every course
      const now = new Date();
      const perCourse = await Promise.all(
        mine.map((course) =>
          getCourseSessions(course.id, user.id).then(
            (sessions: { session_date: string }[] | null) =>
              (sessions || []).filter((s) => new Date(s.session_date) < now).length,
            (err: unknown) => {
              console.error(`Error fetching sessions for course ${course.id}:`, err);
              return 0;
            },
          ),
        ),
      );
      setSessionsDone(perCourse.reduce((a, n) => a + n, 0));
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setError("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount and on retry
    load();
  }, [load]);

  const remove = async (course: Course) => {
    if (!user) return;
    const ok = await confirm({
      title: `Are you sure you want to delete "${course.title}"?`,
      description: "This action cannot be undone.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    try {
      setDeleting(course.id);
      await deleteCourse(course.id, user.id);
      setCourses((all) => all.filter((c) => c.id !== course.id));
      setStats(await getEnrollmentStats(user.id));
    } catch (err) {
      console.error("Error deleting course:", err);
      toast.error("Failed to delete course. Please try again.");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div>
      <PortalSwitcher />

      <DashboardHeader
        title="Instructor Dashboard"
        summary={
          <div className="flex flex-col gap-2">
            <p className="m-0 text-base text-(--muted-ink)">
              Welcome back, {profile?.first_name || "Instructor"}
            </p>
            <NeurodiversityBadges
              profile={profile?.neurodiversity_profile}
              size="small"
              showLabel={false}
            />
          </div>
        }
        actions={
          <Button asChild size="lg" className={BTN_LIP.default}>
            <Link to="/teach/create-course">Create New Course</Link>
          </Button>
        }
      />

      {!profile?.expertise?.length && (
        <div className={NOTE + " mb-10 flex flex-wrap items-center justify-between gap-4"}>
          <p className="m-0 max-w-[60ch] text-(--ink)">
            Complete your instructor profile to help students learn more about your teaching
            specializations
          </p>
          <Button asChild size="lg" className={BTN_LIP.default}>
            <Link to="/profile?section=instructor">Complete Profile</Link>
          </Button>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col gap-6">
          <p className="sr-only" role="status">
            Loading dashboard...
          </p>
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-start gap-4">
          <p className="m-0 text-(--muted-ink)">{error}</p>
          <Button size="lg" className={BTN_LIP.default} onClick={load}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          <StatGrid
            stats={[
              [courses.length, "Total Courses"],
              [stats?.activeEnrollments || 0, "Active Students"],
              [sessionsDone, "Sessions Completed"],
            ]}
          />

          <DashboardSection>
            {courses.length === 0 ? (
              <DashboardEmpty
                text="You haven't created any courses yet."
                to="/teach/create-course"
                label="Create Your First Course"
              />
            ) : (
              <div className="flex flex-col gap-4">
                {courses.map((course) => {
                  const enrolled = stats?.enrollmentsByCourse?.[course.title]?.active || 0;
                  const limit = course.enrollment_limit;
                  const description = clip(course.description);

                  return (
                    <div key={course.id} className={COURSE_ROW}>
                      <div className="min-w-0 flex-1">
                        <CourseRowTitle id={course.id} title={course.title} />
                        {description && (
                          <p className="m-0 line-clamp-2 text-base leading-normal text-(--muted-ink)">
                            {description}
                          </p>
                        )}
                        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
                          <span className={`${META} flex items-center gap-2`}>
                            <UsersThree aria-hidden="true" weight="duotone" size={20} />
                            {enrolled} active{limit ? ` / ${limit}` : ""} students
                            {!!limit && enrolled >= limit && (
                              <span className="font-bold"> (FULL)</span>
                            )}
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
                          <span
                            className={`${META} flex items-center gap-1.5 rounded-full border border-(--line) px-3 py-0.5 font-semibold`}
                          >
                            {course.is_published ? (
                              <CheckCircle aria-hidden="true" weight="duotone" size={18} />
                            ) : (
                              <PencilSimple aria-hidden="true" weight="duotone" size={18} />
                            )}
                            {course.is_published ? "Published" : "Draft"}
                          </span>
                        </div>
                      </div>

                      <CourseRowActions
                        primary={{
                          to: `/teach/course/${course.id}/manage`,
                          label: "Manage Course",
                        }}
                        chatTo={`/teach/course/${course.id}/manage?tab=chat`}
                        meetingLink={course.meeting_link}
                        sessionsTo={`/teach/course/${course.id}/sessions`}
                        remove={{
                          title: "Delete Course",
                          busy: deleting === course.id,
                          onClick: () => remove(course),
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </DashboardSection>
        </>
      )}
    </div>
  );
}
