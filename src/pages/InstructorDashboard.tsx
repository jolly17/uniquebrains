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
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { BTN_PRIMARY } from "@/lib/styles";
import { cn } from "@/lib/utils";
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
      const [found, enrollStats] = await Promise.all([
        getInstructorCourses(user.id),
        getEnrollmentStats(user.id),
      ]);
      const mine: Course[] = found || [];
      setCourses(mine);
      setStats(enrollStats);

      // sessions already in the past, summed over every course
      const now = new Date();
      const counts = await Promise.all(
        mine.map(async (course) => {
          try {
            const sessions: { session_date: string }[] =
              (await getCourseSessions(course.id, user.id)) || [];
            return sessions.filter((s) => new Date(s.session_date) < now).length;
          } catch (err) {
            console.error(`Error fetching sessions for course ${course.id}:`, err);
            return 0;
          }
        }),
      );
      setSessionsDone(counts.reduce((a, b) => a + b, 0));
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
    if (
      !window.confirm(
        `Are you sure you want to delete "${course.title}"? This action cannot be undone.`,
      )
    )
      return;
    try {
      setDeleting(course.id);
      await deleteCourse(course.id, user.id);
      setCourses((all) => all.filter((c) => c.id !== course.id));
      setStats(await getEnrollmentStats(user.id));
    } catch (err) {
      console.error("Error deleting course:", err);
      alert("Failed to delete course. Please try again.");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px]">
      <DashboardHeader
        title="Instructor Dashboard"
        summary={
          <div className="mt-2">
            <p className="mb-2 text-[0.95rem] text-(--text-secondary)">
              Welcome back, {profile?.first_name || "Instructor"}!
            </p>
            <NeurodiversityBadges
              profile={profile?.neurodiversity_profile}
              size="small"
              showLabel={false}
            />
          </div>
        }
        actions={
          <Link to="/teach/create-course" className={BTN_PRIMARY}>
            Create New Course
          </Link>
        }
      />

      {!profile?.expertise?.length && (
        <div className="mb-8 flex items-center justify-between gap-4 rounded-lg border border-[#fbbf24] bg-[#fef3c7] p-4">
          <div className="flex items-center gap-3">
            <span className="text-[1.5rem]">📝</span>
            <p className="m-0 text-[#92400e]">
              Complete your instructor profile to help students learn more about your teaching
              specializations
            </p>
          </div>
          <Link to="/profile?section=instructor" className={cn(BTN_PRIMARY, "whitespace-nowrap")}>
            Complete Profile
          </Link>
        </div>
      )}

      {loading ? (
        <>
          <p role="status" className="sr-only">
            Loading dashboard...
          </p>
          <div aria-hidden="true">
            <div className="mb-12 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-6 max-md:grid-cols-1 max-md:gap-4">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
            <Skeleton className="mb-6 h-8 w-40" />
            <div className="flex flex-col gap-4">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-8 rounded-xl bg-white p-8 shadow-(--shadow) max-md:flex-col max-md:items-stretch dark:bg-[#1f2937]"
                >
                  <div className="flex flex-1 flex-col gap-3">
                    <Skeleton className="h-7 w-1/2" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-1/3" />
                  </div>
                  <Skeleton className="h-11 w-44" />
                </div>
              ))}
            </div>
          </div>
        </>
      ) : error ? (
        <div className="flex flex-col items-center gap-4 p-12 text-center">
          <p>{error}</p>
          <button type="button" onClick={load} className={cn(BTN_PRIMARY, "mt-4")}>
            Retry
          </button>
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
                    <div key={course.id} className={`${COURSE_ROW} max-md:gap-4`}>
                      <div className="flex-1">
                        <CourseRowTitle id={course.id} title={course.title} />
                        {description && (
                          <p className="mb-3 line-clamp-2 text-[0.875rem] leading-[1.5] text-(--text-secondary)">
                            {description}
                          </p>
                        )}
                        <div className="mb-4 flex flex-col flex-wrap gap-6">
                          <span className={META}>
                            👥 {enrolled} active{limit ? ` / ${limit}` : ""} students
                            {!!limit && enrolled >= limit && (
                              <span className="font-semibold"> (FULL)</span>
                            )}
                          </span>
                          {!course.is_self_paced && course.session_duration && (
                            <span className={META}>📅 {course.session_duration} min sessions</span>
                          )}
                          {course.is_self_paced && <span className={META}>⏰ Self-paced</span>}
                          <span
                            className={`${META} rounded-full px-3 py-1 font-semibold capitalize`}
                          >
                            {course.is_published ? "🟢 Published" : "📝 Draft"}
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
