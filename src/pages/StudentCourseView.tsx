import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";

import { useCourse, useEnrollment } from "@/apis/courses";
import { useCourseSessions } from "@/apis/learning";
import BackButton from "@/components/BackButton";
import StudentChat from "@/components/chat/StudentChat";
import { StudentHomework } from "@/components/homework/student-homework";
import { StudentResources } from "@/components/resources/student-resources";
import { SessionList } from "@/components/SessionList";
import { PageContainer, PageDescription, PageTitle } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { convertToLocalTime, formatTimeWithTimezone } from "@/utils/timezoneUtils";

type Course = {
  title: string;
  instructorName?: string;
  instructor_id?: string;
  course_type?: string | null;
  selected_days?: string[] | null;
  session_time?: string | null;
  timezone?: string | null;
  session_duration?: number | null;
  frequency?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  has_end_date?: boolean | null;
  meeting_link?: string | null;
};
const TABS = [
  ["sessions", "📅 Sessions"],
  ["homework", "📝 Homework"],
  ["resources", "📚 Resources"],
  ["chat", "💬 Chat"],
] as const;
const H3 = "mb-4 text-xl font-bold";
const LABEL = "text-sm font-medium text-muted-foreground";

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className={LABEL}>{label}</span>
      <span className="font-semibold break-words">{value}</span>
    </div>
  );
}

export default function StudentCourseView() {
  const { courseId = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const { user, activeStudent } = useAuth();
  const tab = params.get("tab") || "sessions";
  const courseQuery = useCourse(courseId);
  const studentId = activeStudent?.id || user?.id;
  const sessionsQuery = useCourseSessions(courseId, studentId);
  const enrollment = useEnrollment(courseId, studentId);
  const course: Course | undefined = courseQuery.data;
  const sessions = sessionsQuery.data;
  const failed = (courseQuery.isError && !course) || (sessionsQuery.isError && !sessions);

  if (!user) return null;
  // nothing here until the payment is confirmed, the course page says how to pay
  if (enrollment.data?.status === "pending") {
    return <Navigate to={`/courses/${courseId}`} replace />;
  }

  if (!failed && (courseQuery.isPending || sessionsQuery.isPending || enrollment.isPending)) {
    return (
      <PageContainer>
        <p role="status" className="sr-only">
          Loading course...
        </p>
        <div aria-hidden="true" className="flex flex-col gap-6">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-10 w-full max-w-md" />
          <Skeleton className="h-10 w-full max-w-md" />
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      </PageContainer>
    );
  }

  if (failed || !course || !sessions) {
    return (
      <PageContainer>
        <Empty className="border">
          <EmptyHeader>
            <EmptyDescription role="alert" className="text-destructive">
              {failed ? "Failed to load course" : "Course not found"}
            </EmptyDescription>
          </EmptyHeader>
          <Button asChild>
            <Link to="/courses/my-courses">Back to my courses</Link>
          </Button>
        </Empty>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <BackButton to="/my-courses" label="Back to my courses" />
      <div className="mb-6">
        <PageTitle>{course.title}</PageTitle>
        <PageDescription className="mt-1">with {course.instructorName}</PageDescription>
      </div>

      <Tabs value={tab} onValueChange={(next) => setParams({ tab: next })}>
        <TabsList className="h-auto w-full justify-start overflow-x-auto sm:w-fit">
          {TABS.map(([value, label]) => (
            <TabsTrigger
              key={value}
              value={value}
              className="h-10 flex-none px-4 text-base whitespace-nowrap"
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="sessions">
          <Card>
            <CardContent className="flex min-w-0 flex-col gap-6">
              <h2 className="text-2xl font-bold">Sessions</h2>

              {course.course_type === "group" && !!course.selected_days?.length && (
                <div className="rounded-xl bg-secondary p-4 text-secondary-foreground md:p-6">
                  <h3 className={H3}>📅 Class schedule</h3>
                  <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Detail label="Days:" value={course.selected_days.join(", ")} />
                    <Detail
                      label="Time:"
                      value={
                        course.session_time && course.timezone
                          ? formatTimeWithTimezone(
                              convertToLocalTime(course.session_time, course.timezone),
                            )
                          : course.session_time || "To be announced"
                      }
                    />
                    <Detail label="Duration:" value={`${course.session_duration} minutes`} />
                    <Detail label="Frequency:" value={course.frequency || "Weekly"} />
                  </div>
                  {course.start_date && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border pt-4">
                      <span className={LABEL}>Start date:</span>
                      <span className="font-semibold">
                        {new Date(course.start_date).toLocaleDateString("en-US")}
                      </span>
                      {course.has_end_date && course.end_date && (
                        <>
                          <span className={`${LABEL} sm:ml-6`}>End date:</span>
                          <span className="font-semibold">
                            {new Date(course.end_date).toLocaleDateString("en-US")}
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {course.course_type === "one-on-one" && (
                <div className="rounded-xl bg-secondary p-4 text-secondary-foreground md:p-6">
                  <h3 className={H3}>📅 Class schedule</h3>
                  <p className="m-0 leading-relaxed">
                    📝 Your class schedule will be arranged directly with your instructor after
                    enrollment. They will reach out to you to find times that work best for both of
                    you.
                  </p>
                </div>
              )}

              <SessionList
                sessions={sessions}
                courseTitle={course.title}
                joinLink={course.meeting_link}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="homework">
          <StudentHomework courseId={courseId} />
        </TabsContent>
        <TabsContent value="resources">
          <StudentResources courseId={courseId} />
        </TabsContent>
        <TabsContent value="chat">
          <StudentChat courseId={courseId} course={course} />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
