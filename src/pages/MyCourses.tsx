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
import StarRating from "@/components/StarRating";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/lib/styles";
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

const PAGE = "mx-auto max-w-[1200px] p-8 max-md:p-4";
const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : "");

export default function MyCourses() {
  const { user, profile, activeStudent } = useAuth();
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
    if (!window.confirm(`Are you sure you want to unenroll from "${course.title}"?`)) return;
    try {
      setLeaving(course.id);
      if (!enrollments.some((e) => e.course_id === course.id))
        throw new Error("Enrollment not found");
      await withdrawStudent(course.id, studentId ?? "");
      setCourses((all) => all.filter((c) => c.id !== course.id));
      setEnrollments((all) => all.filter((e) => e.course_id !== course.id));
    } catch (err) {
      console.error("Error unenrolling:", err);
      alert("Failed to unenroll. Please try again.");
    } finally {
      setLeaving(null);
    }
  };

  if (error) {
    return (
      <div className={PAGE}>
        <div className="flex flex-col items-center gap-4 p-12 text-center">
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={PAGE}>
        <p role="status" className="sr-only">
          Loading your courses...
        </p>
        <div aria-hidden="true">
          <div className="mb-8 flex flex-wrap items-start justify-between gap-4 max-md:flex-col">
            <div className="flex flex-col gap-3">
              <Skeleton className="h-10 w-72" />
              <Skeleton className="h-5 w-48" />
            </div>
            <Skeleton className="h-11 w-80 max-md:w-full" />
          </div>
          <div className="mb-12 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-6 max-md:grid-cols-1 max-md:gap-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
          <Skeleton className="mb-6 h-8 w-40" />
          <div className="flex flex-col gap-6">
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
    <div className={PAGE}>
      <DashboardHeader
        title={activeStudent ? `${name}'s Dashboard` : "My Learning Dashboard"}
        summary={
          <div className="flex flex-col gap-2">
            <p className="m-0 text-(--text-secondary)">
              {activeStudent
                ? `Learning progress for ${name}`
                : `Welcome back, ${profile?.first_name || "Student"}!`}
            </p>
            <NeurodiversityBadges profile={neuro} size="small" showLabel={false} />
          </div>
        }
        actions={
          <div className="flex flex-wrap gap-3">
            <Link to="/courses" className={BTN_PRIMARY}>
              Browse More Courses
            </Link>
            <Link to="/teach/create-course" className={BTN_SECONDARY}>
              Create Course
            </Link>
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
          <div className="flex flex-col gap-6">
            {courses.map((course) => (
              <div key={course.id} className={`${COURSE_ROW} max-md:p-4`}>
                <div className="flex-1">
                  <CourseRowTitle id={course.id} title={course.title} />
                  <p className="line-clamp-2 text-[0.875rem] leading-[1.4] text-(--text-secondary)">
                    {course.description}
                  </p>
                  <div className="mb-4 flex flex-col flex-wrap gap-6">
                    <span className={`${META} font-semibold`}>👨‍🏫 {course.instructorName}</span>
                    {!course.is_self_paced && course.session_duration && (
                      <span className={META}>📅 {course.session_duration} min sessions</span>
                    )}
                    {course.is_self_paced && <span className={META}>⏰ Self-paced</span>}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-8 border-t border-[#e5e7eb] pt-4 dark:border-[#374151]">
                    <div className="flex items-center gap-2">
                      <StarRating rating={course.averageRating} />
                      <span className={META}>({course.totalRatings} ratings)</span>
                    </div>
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
