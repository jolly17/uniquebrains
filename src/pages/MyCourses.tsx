import { useState } from "react";
import { Link } from "react-router-dom";

import { useLeaveCourse, useMyCourses } from "@/apis/learning";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { PageContainer } from "@/components/page";

import {
  CourseRow,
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
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { requestExpiry } from "@/lib/pricing";
import { trackEvent } from "@/utils/analytics";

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

export default function MyCourses() {
  const { user, profile } = useAuth();
  const [asking, setAsking] = useState<Course | null>(null);

  const studentId = user?.id;
  const { data, isError, isPending } = useMyCourses(studentId);
  const leave = useLeaveCourse(studentId);

  if (isError && !data) {
    return (
      <PageContainer>
        <p role="alert" className="p-12 text-center text-destructive">
          Failed to load your courses
        </p>
      </PageContainer>
    );
  }

  if (isPending) {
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

  const { enrollments } = data;
  const courses: Course[] = data.courses;
  // asked for a paid place, not confirmed yet
  const requests = new Map(
    enrollments.filter((e) => e.status === "pending").map((e) => [e.course_id, e.enrolled_at]),
  );
  const joined = courses.filter((c) => !requests.has(c.id));
  // progress is a rough 0-100 per course, ten points to a session
  const sessionsDone = Math.floor(enrollments.reduce((sum, e) => sum + (e.progress || 0), 0) / 10);

  return (
    <PageContainer>
      <DashboardHeader
        title="My learning dashboard"
        summary={
          <div className="flex flex-col gap-2">
            <p className="m-0 text-muted-foreground">
              Welcome back, {profile?.first_name || "Student"}!
            </p>
            <NeurodiversityBadges
              profile={profile?.neurodiversity_profile}
              size="small"
              showLabel={false}
            />
          </div>
        }
        actions={
          <div className="flex flex-wrap gap-3">
            <Button asChild size="pill">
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
          [joined.length, "Enrolled courses"],
          [new Set(joined.map((c) => c.instructor_id)).size, "Instructors"],
          [sessionsDone, "Sessions completed"],
        ]}
      />

      <DashboardSection>
        {courses.length ? (
          <div className="flex flex-col gap-6">
            {courses.map((course) => (
              <CourseRow key={course.id}>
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

                {requests.has(course.id) ? (
                  <div className="flex shrink-0 flex-col items-start gap-3 md:items-center">
                    <Badge variant="secondary">Payment pending</Badge>
                    <span className={META}>
                      Cancels on {requestExpiry(requests.get(course.id)!)}
                    </span>
                    <Button asChild className="min-h-10">
                      <Link to={`/courses/${course.id}`}>How to pay</Link>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setAsking(course)}
                      disabled={leave.isPending && leave.variables === course.id}
                    >
                      Cancel request
                    </Button>
                  </div>
                ) : (
                  <CourseRowActions
                    primary={{ to: `/learn/course/${course.id}/view`, label: "Continue learning" }}
                    chatTo={`/learn/course/${course.id}/view?tab=chat`}
                    meetingLink={course.meeting_link}
                    sessionsTo={`/learn/course/${course.id}/sessions`}
                    remove={{
                      title: "Unenroll",
                      busy: leave.isPending && leave.variables === course.id,
                      onClick: () => setAsking(course),
                    }}
                  />
                )}
              </CourseRow>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <DashboardEmpty
              text="You haven't enrolled in any courses yet."
              to="/courses"
              label="Browse courses"
            />
            <p className="text-center text-sm text-muted-foreground">
              Want to share what you know?{" "}
              <Link
                to="/teach"
                onClick={() => trackEvent("start_teaching_click", { location: "my_courses" })}
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Teach a course
              </Link>
            </p>
          </div>
        )}
      </DashboardSection>

      {asking && (
        <ConfirmDialog
          title={requests.has(asking.id) ? "Cancel your request?" : "Unenroll from this course?"}
          confirmLabel={requests.has(asking.id) ? "Cancel request" : "Unenroll"}
          onCancel={() => setAsking(null)}
          onConfirm={() => {
            leave.mutate(asking.id);
            setAsking(null);
          }}
        >
          <p>
            {requests.has(asking.id)
              ? `Your place in "${asking.title}" will be given up.`
              : `You will leave "${asking.title}".`}
          </p>
        </ConfirmDialog>
      )}
    </PageContainer>
  );
}
