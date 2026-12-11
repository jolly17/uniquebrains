import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import BackButton from "@/components/BackButton";
import ComingSoonBanner from "@/components/ComingSoonBanner";
import { PageContainer, PageDescription, PageTitle } from "@/components/page";
import InfoBanner from "@/components/InfoBanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { getCourseById } from "@/services/courseService";
import { getCourseSessions } from "@/services/sessionService";
import { convertToLocalTime, formatTimeWithTimezone } from "@/utils/timezoneUtils";
import StudentChat from "./StudentChat";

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
type Session = {
  id: string;
  title?: string | null;
  session_date: string;
  duration_minutes?: number | null;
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
  const [course, setCourse] = useState<Course | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const tab = params.get("tab") || "sessions";
  const uid = user?.id;

  useEffect(() => {
    if (!courseId || !uid) return;
    let live = true;
    (async () => {
      try {
        const [c, s] = await Promise.all([
          getCourseById(courseId),
          getCourseSessions(courseId, activeStudent?.id || uid),
        ]);
        if (!live) return;
        setCourse(c);
        setSessions(s || []);
      } catch (err) {
        console.error("Error fetching course:", err);
        if (live) setError("Failed to load course");
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [courseId, uid, activeStudent]);

  if (!user) return null;

  if (loading) {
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

  if (error || !course) {
    return (
      <PageContainer>
        <Empty className="border">
          <EmptyHeader>
            <EmptyDescription role="alert" className="text-destructive">
              {error || "Course not found"}
            </EmptyDescription>
          </EmptyHeader>
          <Button asChild>
            <Link to="/courses/my-courses">Back to my courses</Link>
          </Button>
        </Empty>
      </PageContainer>
    );
  }

  const now = new Date();
  const done = sessions.filter((s) => new Date(s.session_date) < now).length;
  const percent = sessions.length ? Math.round((done / sessions.length) * 100) : 0;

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

              {sessions.length > 0 && (
                <div className="rounded-xl border border-border p-4 md:p-6">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-semibold">
                    <span>Course progress</span>
                    <span className="text-lg font-bold text-primary">{percent}% complete</span>
                  </div>
                  <Progress value={percent} className="mb-3" />
                  <p className="text-center text-sm text-muted-foreground">
                    {done} of {sessions.length} sessions completed
                  </p>
                </div>
              )}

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

              {sessions.length > 0 ? (
                <div className="flex flex-col gap-4">
                  <h3 className={H3}>All sessions</h3>
                  {sessions.map((s) => {
                    const at = new Date(s.session_date);
                    const past = at < now;
                    return (
                      <div
                        key={s.id}
                        className={`grid grid-cols-1 items-center gap-4 rounded-xl border border-border p-4 sm:grid-cols-[auto_1fr_auto] sm:gap-6 ${past ? "opacity-70" : ""}`}
                      >
                        <div className="flex flex-col items-start gap-1 rounded-lg bg-muted p-3 sm:min-w-32 sm:items-center">
                          <div className="font-semibold sm:text-center">
                            {at.toLocaleDateString("en-US", {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {at.toLocaleTimeString("en-US", {
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: true,
                            })}
                          </div>
                          <Badge variant="secondary">{s.duration_minutes} min</Badge>
                        </div>
                        <div className="flex min-w-0 flex-col items-start gap-2">
                          <div className="font-semibold break-words">{s.title || "Session"}</div>
                          {course.meeting_link && (
                            <Button asChild size="sm" className="min-h-10">
                              <a
                                href={course.meeting_link}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                🔗 Join meeting
                              </a>
                            </Button>
                          )}
                        </div>
                        <div>
                          <Badge variant={past ? "secondary" : "outline"}>
                            {past ? "✓ Completed" : "Upcoming"}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <InfoBanner icon>
                  Your upcoming class sessions will appear here. Check back soon!
                </InfoBanner>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="homework">
          <ComingSoonBanner featureName="homework assignments" />
        </TabsContent>
        <TabsContent value="resources">
          <ComingSoonBanner featureName="course resources" />
        </TabsContent>
        <TabsContent value="chat">
          <StudentChat courseId={courseId} course={course} />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
