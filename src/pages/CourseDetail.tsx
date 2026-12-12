import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import {
  useCourse,
  useDeleteCourse,
  useEnroll,
  useEnrollment,
  usePublishedCourses,
  useWithdraw,
} from "@/apis/courses";
import { type CourseSummary } from "@/components/CourseCard";
import CourseCarousel from "@/components/CourseCarousel";
import CourseReviews from "@/components/CourseReviews";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import ErrorState from "@/components/ErrorState";
import { PageField } from "@/components/page/PageField";
import PageErrorBoundary from "@/components/PageErrorBoundary";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import StudentChat from "@/components/chat/StudentChat";
import { SessionList } from "@/components/SessionList";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import { addBreadcrumb } from "@/lib/sentry";
import { section } from "@/lib/sections";
import { CARD, HEADING, PILL, TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { getCategoryLabel } from "@/utils/courseImageGenerator";
import { resetMetaTags, updateCourseMetaTags } from "@/utils/metaTags";
import {
  convertToLocalTime,
  formatTimeWithTimezone,
  getUserTimezone,
  isSameTimezone,
} from "@/utils/timezoneUtils";

type Course = CourseSummary & {
  instructor_id: string;
  instructorExpertise?: string[];
  isSelfPaced?: boolean;
  course_type?: string;
  selected_days?: string[];
  session_time?: string;
  timezone?: string;
  session_duration?: number;
  frequency?: string;
  start_date?: string;
  has_end_date?: boolean;
  end_date?: string;
  meeting_link?: string;
  sessions?: ComponentProps<typeof SessionList>["sessions"];
};

const showDate = (d: string) => new Date(d).toLocaleDateString("en-US");

// facts for the schedule card, empty for self-paced and unknown course types
function scheduleFacts(course: Course): [string, ReactNode][] {
  if (course.isSelfPaced) return [];
  if (course.course_type === "one-on-one") {
    return [["Schedule", "To be discussed between instructor and student after enrollment"]];
  }
  if (course.course_type !== "group") return [];

  const converted = !!course.timezone && !isSameTimezone(course.timezone, getUserTimezone());
  const time = course.session_time
    ? formatTimeWithTimezone(
        converted
          ? convertToLocalTime(course.session_time, course.timezone ?? "")
          : course.session_time,
      ) + (converted ? " (converted to your timezone)" : "")
    : "Not set";
  const facts: [string, ReactNode][] = [
    ["Days", course.selected_days?.join(", ") || "Not set"],
    ["Time", time],
    ["Duration", `${course.session_duration} minutes`],
    ["Frequency", course.frequency || "weekly"],
  ];
  if (course.start_date) facts.push(["Start date", showDate(course.start_date)]);
  if (course.has_end_date && course.end_date) facts.push(["End date", showDate(course.end_date)]);
  return facts;
}

function Gate({ title, text, action }: { title: string; text: string; action: ReactNode }) {
  return (
    <div className={cn(CARD, "flex max-w-xl flex-col items-start gap-3 p-6")}>
      <strong className="text-xl">{title}</strong>
      <p className="text-lg text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}

function CourseDetailContent() {
  const { courseId = "" } = useParams();
  const { user, activeStudent } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [showSuccess, setShowSuccess] = useState(false);
  const [confirming, setConfirming] = useState<"unenroll" | "delete" | null>(null);

  const studentId = activeStudent?.id ?? user?.id;
  const { data, isLoading, error, refetch } = useCourse(courseId);
  const course = data as Course | undefined;
  const { data: enrolled = false } = useEnrollment(courseId, studentId);
  const { data: moreData } = usePublishedCourses(course?.instructor_id, !!course?.instructor_id);
  const otherCourses = ((moreData ?? []) as CourseSummary[]).filter((c) => c.id !== courseId);
  const enroll = useEnroll(courseId);
  const withdraw = useWithdraw(courseId);
  const remove = useDeleteCourse(courseId);

  useEffect(() => {
    addBreadcrumb({
      category: "navigation",
      message: "Course detail page loaded",
      level: "info",
      data: { courseId },
    });
    return resetMetaTags;
  }, [courseId]);
  useEffect(() => updateCourseMetaTags(course ?? null), [course]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-page px-6 py-12 md:px-12">
        <p role="status" className="sr-only">
          Loading course...
        </p>
        <div aria-hidden className="grid gap-12 lg:grid-cols-[1fr_380px]">
          <div className="flex flex-col gap-5">
            <Skeleton className="h-9 w-32 rounded-full" />
            <Skeleton className="h-16 w-3/4" />
            <Skeleton className="h-24 w-full" />
          </div>
          <Skeleton className="h-72 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <ErrorState
        message={error ? getUserFriendlyMessage(error) : "Course not found"}
        onRetry={() => refetch()}
      />
    );
  }

  const isInstructor = !!user && course.instructor_id === user.id;
  const limit = course.enrollmentLimit;
  const current = course.currentEnrollment ?? 0;
  const isFull = !!limit && current >= limit;
  const spotsLeft = limit ? limit - current : null;
  const facts = scheduleFacts(course);
  const tab = TABS.some(([k]) => k === params.get("tab")) ? params.get("tab")! : "about";
  const initials = (course.instructorName ?? "")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

  const onEnroll = () => {
    if (!user) return navigate("/login", { state: { from: `/courses/${courseId}` } });
    if (isFull) return toast.error("Sorry, this class is full!");
    enroll.mutate(studentId!, {
      onSuccess: () => setShowSuccess(true),
      onError: (err) => toast.error(err.message || "Failed to enroll in course. Please try again."),
    });
  };

  const onUnenroll = () => {
    withdraw.mutate(studentId!, {
      onSuccess: () => {
        setConfirming(null);
        setShowSuccess(false);
        toast.success("Successfully unenrolled from the course");
      },
      onError: () => toast.error("Failed to unenroll. Please try again."),
    });
  };

  const onDelete = () => {
    if (!user) return;
    remove.mutate(user.id, {
      onSuccess: () => {
        toast.success("Course deleted successfully");
        navigate("/teach/dashboard");
      },
      onError: (err) => toast.error(err.message || "Failed to delete course. Please try again."),
    });
  };

  const enrollButton = (
    <Button className={PILL} onClick={onEnroll} disabled={enroll.isPending || isFull}>
      {isFull ? "Class full" : "Enroll now"}
    </Button>
  );

  return (
    <>
      {confirming === "unenroll" && (
        <ConfirmDialog
          title="Leave this course?"
          confirmLabel="Unenroll"
          busyLabel="Unenrolling..."
          busy={withdraw.isPending}
          onCancel={() => setConfirming(null)}
          onConfirm={onUnenroll}
        >
          You'll stop getting session updates for "{course.title}". You can enrol again later.
        </ConfirmDialog>
      )}
      {confirming === "delete" && (
        <ConfirmDialog
          title="Delete this course?"
          busy={remove.isPending}
          onCancel={() => setConfirming(null)}
          onConfirm={onDelete}
        >
          "{course.title}" and its sessions will be removed for everyone. This can't be undone.
        </ConfirmDialog>
      )}
      <PageField
        sectionId="courses"
        title={course.title}
        description={<span className="line-clamp-3">{course.description}</span>}
        breadcrumbs={[{ label: "Courses", path: "/courses" }, { label: course.title }]}
        emojis={[
          {
            icon: section("courses").emoji,
            size: 300,
            className: "-right-16 -top-10 max-sm:opacity-25",
          },
        ]}
      >
        <Badge className="border-2 border-edge bg-card px-3 py-0.5 text-base font-bold text-foreground">
          {getCategoryLabel(course.category)}
        </Badge>
        {course.price === 0 && (
          <Badge className="border-2 border-edge bg-card px-3 py-0.5 text-base font-bold text-foreground">
            Free
          </Badge>
        )}
      </PageField>

      <div className="mx-auto grid max-w-page items-start gap-8 px-6 py-10 md:px-12 md:py-14 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Tabs
          value={tab}
          onValueChange={(v) => setParams(v === "about" ? {} : { tab: v }, { replace: true })}
          className="min-w-0 gap-7"
        >
          <TabsList className="h-auto max-w-full justify-start self-start overflow-x-auto rounded-full p-1">
            {TABS.map(([key, label]) => (
              <TabsTrigger
                key={key}
                value={key}
                className="rounded-full px-3 py-2 text-sm font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground sm:px-5 sm:text-base"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="about" className="flex flex-col gap-8">
            <div className="flex max-w-prose flex-col gap-3">
              <h2 className={HEADING}>About this course</h2>
              <p className="text-xl leading-relaxed whitespace-pre-line">{course.description}</p>
            </div>

            <Link
              to={`/instructor/${course.instructor_id}`}
              className={cn(CARD, "flex max-w-lg items-center gap-4 p-5")}
            >
              <Avatar className="size-12 border-2 border-edge">
                <AvatarFallback className="bg-courses font-bold">{initials}</AvatarFallback>
              </Avatar>
              <span className="flex flex-col">
                <span className="text-sm font-semibold text-muted-foreground">Instructor</span>
                <strong className="text-xl">{course.instructorName}</strong>
                {!!course.instructorExpertise?.length && (
                  <span className="text-base text-muted-foreground">
                    Specializes in: {course.instructorExpertise.join(", ")}
                  </span>
                )}
              </span>
            </Link>

            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-bold tracking-tight">Course schedule</h2>
              {course.isSelfPaced ? (
                <p className="text-lg">Self-paced, learn at your own speed.</p>
              ) : (
                facts.length > 0 && (
                  <dl
                    className={cn(
                      CARD,
                      "grid max-w-xl grid-cols-[auto_1fr] gap-x-9 gap-y-3 p-6 text-lg",
                    )}
                  >
                    {facts.map(([k, v]) => (
                      <div key={k} className="contents">
                        <dt className="font-semibold text-muted-foreground">{k}</dt>
                        <dd className="font-bold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )
              )}
            </div>
          </TabsContent>

          {GATED.map(([key, title, text]) => (
            <TabsContent key={key} value={key} className="flex flex-col gap-5">
              {/* the chat brings its own heading */}
              {!(enrolled && key === "chat") && <h2 className={HEADING}>{title}</h2>}
              {isInstructor ? (
                <Gate
                  title={`Manage ${title.toLowerCase()}`}
                  text="Add and edit these from your course manager."
                  action={
                    <Link to={`/teach/course/${courseId}/manage`} className={TEXT_LINK}>
                      Open course manager
                    </Link>
                  }
                />
              ) : enrolled && key === "sessions" ? (
                <SessionList sessions={course.sessions ?? []} joinLink={course.meeting_link} />
              ) : enrolled && key === "chat" ? (
                <StudentChat courseId={courseId} course={course} />
              ) : enrolled ? (
                <Gate
                  title={`Your ${title.toLowerCase()}`}
                  text="Everything for enrolled students lives in your course view."
                  action={
                    <Link to={`/learn/course/${courseId}/view?tab=${key}`} className={TEXT_LINK}>
                      Open {title.toLowerCase()}
                    </Link>
                  }
                />
              ) : (
                <Gate
                  title={`${title} is for enrolled students`}
                  text={text}
                  action={enrollButton}
                />
              )}
            </TabsContent>
          ))}
        </Tabs>

        <aside
          className={cn(
            CARD,
            "flex flex-col gap-5 p-5 sm:p-7 lg:sticky lg:top-[var(--site-header-clearance)]",
          )}
        >
          <div className="text-4xl font-extrabold tracking-tight">
            {course.price === 0 ? "Free" : `$${course.price}`}
          </div>

          {!!limit && (
            <div className="flex flex-col gap-2">
              <Progress value={(current / limit) * 100} className="h-2.5 bg-muted" />
              <p className="text-base text-muted-foreground">
                {current} / {limit} students enrolled{" "}
                {!isFull && spotsLeft !== null && spotsLeft <= 5 && (
                  <strong className="text-foreground">Only {spotsLeft} spots left!</strong>
                )}
              </p>
            </div>
          )}

          {isInstructor ? (
            <div className="flex flex-col items-start gap-3">
              <Button asChild className={PILL}>
                <Link to={`/teach/course/${courseId}/manage`}>Manage course</Link>
              </Button>
              <Button type="button" variant="link" onClick={() => setConfirming("delete")}>
                Delete course
              </Button>
            </div>
          ) : enrolled ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-xl font-bold">Enrolled</p>
              <Button
                variant="outline"
                className={cn(PILL, "border-2 border-edge")}
                onClick={() => setConfirming("unenroll")}
                disabled={withdraw.isPending}
              >
                {withdraw.isPending ? "Unenrolling..." : "Unenroll"}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-start">{enrollButton}</div>
          )}

          {showSuccess && enrolled && (
            <div
              role="status"
              className="flex flex-col gap-3 rounded-2xl border-2 border-edge bg-courses p-4"
            >
              <strong className="text-lg">Enrollment successful!</strong>
              <span className="text-base leading-relaxed">
                {activeStudent
                  ? `${activeStudent.first_name} has been enrolled`
                  : "You have been enrolled"}{" "}
                in <strong>{course.title}</strong>. You can now access the course materials and join
                sessions.
              </span>
              <div className="flex flex-wrap items-center gap-5">
                <Button asChild className={PILL}>
                  <Link to="/courses/my-courses">View my courses</Link>
                </Button>
                <Button type="button" variant="link" onClick={() => setShowSuccess(false)}>
                  Continue browsing
                </Button>
              </div>
            </div>
          )}

          <ul className="flex list-none flex-col gap-2 border-t border-border pt-5 pl-0 text-lg text-muted-foreground">
            {PERKS.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </aside>
      </div>

      <CourseReviews courseId={courseId} isEnrolled={enrolled} />

      {otherCourses.length > 0 && (
        <section className="mx-auto max-w-page px-6 pb-16 md:px-12">
          <h2 className={cn(HEADING, "mb-6")}>More courses by {course.instructorName}</h2>
          <CourseCarousel courses={otherCourses} />
        </section>
      )}
    </>
  );
}

export default function CourseDetail() {
  return (
    <PageErrorBoundary pageName="Course Detail">
      <CourseDetailContent />
    </PageErrorBoundary>
  );
}

const TABS = [
  ["about", "About"],
  ["sessions", "Sessions"],
  ["homework", "Homework"],
  ["resources", "Resources"],
  ["chat", "Chat"],
] as const;

// tabs that open the student course view once enrolled
const GATED = [
  ["sessions", "Sessions", "Enrol to get the join link for each session."],
  ["homework", "Homework", "Enrol to see assignments and hand them in."],
  ["resources", "Resources", "Enrol to open the files and links shared for this course."],
  ["chat", "Chat", "Enrol to talk with the instructor and the other students in this course."],
] as const;

const PERKS = ["Live classes", "Online feedback", "Instructor support"];
