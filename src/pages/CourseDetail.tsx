import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { type CourseSummary } from "@/components/CourseCard";
import { confirm } from "@/components/confirm";
import CourseCarousel from "@/components/CourseCarousel";
import CourseReviews from "@/components/CourseReviews";
import ErrorState from "@/components/ErrorState";
import PageErrorBoundary from "@/components/PageErrorBoundary";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { BTN_LIP, SHEET } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import { addBreadcrumb } from "@/lib/sentry";
import { toast } from "sonner";
import { deleteCourse, getAllPublishedCourses, getCourseById } from "@/services/courseService";
import { checkEnrollment, enrollStudent, withdrawStudent } from "@/services/enrollmentService";
import { getCategoryName } from "@/utils/courseImageGenerator";
import { resetMetaTags, updateCourseMetaTags } from "@/utils/metaTags";
import {
  convertToLocalTime,
  formatTimeWithTimezone,
  getUserTimezone,
  isSameTimezone,
} from "@/utils/timezoneUtils";

type Course = CourseSummary & {
  instructor_id: string;
  is_published?: boolean;
  instructorExpertise?: string[];
  isSelfPaced?: boolean;
  sessionDuration?: number;
  sessionFrequency?: string;
  course_type?: string;
  selected_days?: string[];
  session_time?: string;
  timezone?: string;
  session_duration?: number;
  frequency?: string;
  start_date?: string;
  has_end_date?: boolean;
  end_date?: string;
};

const showDate = (d: string) => new Date(d).toLocaleDateString("en-US");

function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl
      className={cn(
        SHEET,
        "grid grid-cols-[auto_1fr] gap-x-8 gap-y-3 p-6 text-base max-sm:grid-cols-1 max-sm:gap-y-1",
      )}
    >
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="font-semibold text-(--muted-ink)">{label}</dt>
          <dd className="font-bold text-(--ink)">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Schedule({ course, spots }: { course: Course; spots: string | null }) {
  if (course.isSelfPaced) {
    return <Facts rows={[["Format", "Self-paced (learn at your own speed)"]]} />;
  }
  if (course.course_type === "one-on-one") {
    return (
      <Facts
        rows={[
          ["Schedule", "Schedule to be discussed between instructor and student after enrollment"],
        ]}
      />
    );
  }
  if (course.course_type !== "group") return null;

  const converted = !!course.timezone && !isSameTimezone(course.timezone, getUserTimezone());
  const rows: [string, React.ReactNode][] = [
    ["Days:", course.selected_days?.join(", ") || "Not set"],
    [
      "Time:",
      course.session_time ? (
        <>
          {formatTimeWithTimezone(
            converted
              ? convertToLocalTime(course.session_time, course.timezone ?? "")
              : course.session_time,
          )}
          {converted && (
            <span className="ml-2 font-normal text-(--muted-ink)">
              (converted to your timezone)
            </span>
          )}
        </>
      ) : (
        "Not set"
      ),
    ],
    ["Duration:", `${course.session_duration} minutes`],
    ["Frequency:", (course.frequency || "weekly").replace(/^./, (c) => c.toUpperCase())],
  ];
  if (course.start_date) rows.push(["Start Date:", showDate(course.start_date)]);
  if (course.has_end_date && course.end_date) rows.push(["End Date:", showDate(course.end_date)]);
  if (spots) rows.push(["Spots", spots]);
  return <Facts rows={rows} />;
}

function CourseDetailContent() {
  const { courseId = "" } = useParams();
  const { user, activeStudent } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [enrolled, setEnrolled] = useState(false);
  const [retry, setRetry] = useState(0);
  const [otherCourses, setOtherCourses] = useState<Course[]>([]);
  const [unenrolling, setUnenrolling] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (!courseId) return;
    let live = true;
    addBreadcrumb({
      category: "navigation",
      message: "Course detail page loaded",
      level: "info",
      data: { courseId },
    });

    getCourseById(courseId)
      .then((data: Course) => {
        if (!live) return;
        setCourse(data);
        setError("");
        updateCourseMetaTags(data);
      })
      .catch((err) => {
        console.error("Error fetching course:", err);
        if (live) setError(getUserFriendlyMessage(err as Error));
      })
      .finally(() => live && setLoading(false));

    return () => {
      live = false;
      resetMetaTags();
    };
  }, [courseId, retry]);

  // the rest loads on its own so the course shows straight away
  const instructorId = course?.instructor_id;
  useEffect(() => {
    if (!instructorId) return;
    let live = true;
    getAllPublishedCourses(instructorId)
      .then((mine: Course[]) => live && setOtherCourses(mine.filter((c) => c.id !== courseId)))
      .catch(() => {}); // the carousel is optional
    return () => {
      live = false;
    };
  }, [instructorId, courseId]);

  useEffect(() => {
    if (!user) return;
    let live = true;
    checkEnrollment(courseId, activeStudent?.id ?? user.id)
      .then((found) => live && setEnrolled(!!found))
      .catch(() => live && setEnrolled(false));
    return () => {
      live = false;
    };
  }, [courseId, user, activeStudent]);

  if (loading) {
    return (
      <div className="grid grid-cols-[1fr_380px] gap-12 max-tablet:grid-cols-1">
        <p role="status" className="sr-only">
          Loading course...
        </p>
        <Skeleton className="h-96 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <ErrorState message={error || "Course not found"} onRetry={() => setRetry((n) => n + 1)} />
    );
  }

  const isInstructor = !!user && course.instructor_id === user.id;
  const limit = course.enrollmentLimit;
  const current = course.currentEnrollment ?? 0;
  const isFull = !!limit && current >= limit;
  const spotsLeft = limit ? limit - current : null;

  const enroll = async () => {
    if (!user) return navigate("/login", { state: { from: `/courses/${courseId}` } });
    if (isFull) return toast.error("Sorry, this class is full!");
    try {
      await enrollStudent(courseId, activeStudent ? null : user.id);
      setShowSuccess(true);
    } catch (err) {
      console.error("Enrollment error:", err);
      toast.error((err as Error).message || "Failed to enroll in course. Please try again.");
    }
  };

  const unenroll = async () => {
    if (!user) return;
    const ok = await confirm({
      title: `Unenroll from "${course.title}"?`,
      description: `Are you sure you want to unenroll from "${course.title}"?`,
      confirmLabel: "Unenroll",
      destructive: true,
    });
    if (!ok) return;
    try {
      setUnenrolling(true);
      await withdrawStudent(courseId, activeStudent?.id ?? user.id);
      setEnrolled(false);
      toast.success("Successfully unenrolled from the course");
    } catch (err) {
      console.error("Error unenrolling:", err);
      toast.error("Failed to unenroll. Please try again.");
    } finally {
      setUnenrolling(false);
    }
  };

  const removeCourse = async () => {
    if (!user) return;
    const ok = await confirm({
      title: `Delete "${course.title}"?`,
      description: `Are you sure you want to delete "${course.title}"? This action cannot be undone.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteCourse(courseId, user.id);
      toast.success("Course deleted successfully");
      navigate("/teach/dashboard");
    } catch (err) {
      console.error("Error deleting course:", err);
      toast.error((err as Error).message || "Failed to delete course. Please try again.");
    }
  };

  const spots = limit ? `${current} of ${limit} taken` : null;
  const initials = (course.instructorName ?? "?")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const summary = course.description.split(/(?<=[.!?])\s/)[0];
  const rest = course.description.slice(summary.length).trim();

  return (
    <div>
      <div className="grid grid-cols-[1fr_380px] gap-12 max-tablet:grid-cols-1">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-wrap items-center gap-2 text-[0.9375rem] font-bold">
            <span className="rounded-full bg-(--sec-tint) px-3 py-1 text-(--sec)">
              {getCategoryName(course.category)}
            </span>
            {course.age_group && (
              <span className="rounded-full border border-(--line) px-3 py-1 text-(--muted-ink)">
                {course.age_group}
              </span>
            )}
          </div>
          <div>
            <h1 className="text-[2.5rem] leading-[1.15] text-(--ink) max-tablet:text-[2rem]">
              {course.title}
            </h1>
            <p className="mt-3 max-w-[70ch] text-xl leading-relaxed text-(--ink)">{summary}</p>
          </div>

          <Link
            to={`/instructor/${course.instructor_id}`}
            className="-mx-3 flex w-fit items-center gap-3 rounded-xl px-3 py-2 no-underline hover:bg-(--surface-2)"
          >
            <Avatar className="size-11">
              <AvatarFallback className="bg-(--sec-tint) font-bold text-(--sec)">
                {initials}
              </AvatarFallback>
            </Avatar>
            <span className="flex flex-col">
              <span className="text-[0.8125rem] font-bold text-(--muted-ink) uppercase">
                Instructor
              </span>
              <span className="text-base font-bold text-(--ink)">{course.instructorName}</span>
              {!!course.instructorExpertise?.length && (
                <span className="text-[0.9375rem] text-(--muted-ink)">
                  Specializes in: {course.instructorExpertise.join(", ")}
                </span>
              )}
            </span>
          </Link>

          {rest && (
            <p className="max-w-[70ch] text-base leading-relaxed text-(--muted-ink)">{rest}</p>
          )}

          <section className="mt-2">
            <h2 className="mb-4 text-xl text-(--ink)">Course Schedule</h2>
            <Schedule course={course} spots={course.isSelfPaced ? spots : null} />
          </section>
        </div>

        <Card
          className={cn(SHEET, "sticky top-[100px] h-fit gap-0 py-0 shadow-none max-tablet:static")}
        >
          <CardContent className="flex flex-col gap-5 p-6">
            <div className="text-[2.25rem] font-extrabold text-(--ink)">
              {course.price === 0 ? "Free" : `$${course.price}`}
            </div>

            {!!limit && (
              <div className="flex flex-col gap-2">
                <Progress value={(current / limit) * 100} className="h-2" />
                <div className="text-[0.9375rem] text-(--muted-ink)">
                  {current} / {limit} students enrolled
                  {isFull ? (
                    " · Class is full"
                  ) : spotsLeft !== null && spotsLeft <= 5 ? (
                    <span className="font-bold text-(--ink)"> · Only {spotsLeft} spots left!</span>
                  ) : null}
                </div>
              </div>
            )}

            {isInstructor ? (
              <div className="flex flex-col gap-2">
                <Button
                  size="lg"
                  className={BTN_LIP.default}
                  onClick={() => navigate(`/teach/course/${courseId}/manage`)}
                >
                  Manage Course
                </Button>
                <Button
                  size="lg"
                  variant="destructive"
                  className={BTN_LIP.destructive}
                  onClick={removeCourse}
                >
                  Delete Course
                </Button>
              </div>
            ) : enrolled ? (
              <div className="flex flex-col gap-2">
                <p className="m-0 text-base font-bold text-(--ink)">Enrolled</p>
                <Button
                  size="lg"
                  variant="outline"
                  className={BTN_LIP.outline}
                  onClick={unenroll}
                  disabled={unenrolling}
                >
                  {unenrolling ? "Unenrolling..." : "Unenroll"}
                </Button>
              </div>
            ) : isFull ? (
              <Button size="lg" variant="outline" className={BTN_LIP.outline} disabled>
                Class Full
              </Button>
            ) : (
              <Button size="lg" className={BTN_LIP.default} onClick={enroll}>
                Enroll Now
              </Button>
            )}

            <ul className="m-0 flex list-none flex-col gap-2 border-t-[1.5px] border-(--line) p-0 pt-5 text-[0.9375rem] text-(--muted-ink)">
              <li>Live classes</li>
              <li>Online feedback</li>
              <li>Instructor support</li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enrollment Successful!</DialogTitle>
            <DialogDescription>
              <strong>
                {activeStudent
                  ? `${activeStudent.first_name} has been enrolled`
                  : "You have been enrolled"}
              </strong>{" "}
              in <strong>{course.title}</strong>.{" "}
              {activeStudent
                ? `${activeStudent.first_name} can now access the course materials and join sessions.`
                : "You can now access the course materials and join sessions."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              size="lg"
              className={BTN_LIP.outline}
              onClick={() => {
                setShowSuccess(false);
                navigate("/courses");
              }}
            >
              Continue Browsing
            </Button>
            <Button
              size="lg"
              className={BTN_LIP.default}
              onClick={() => {
                setShowSuccess(false);
                navigate("/learn/my-courses");
              }}
            >
              View My Courses
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="mt-12">
        <CourseReviews
          courseId={courseId}
          isEnrolled={enrolled}
          onReviewSubmitted={() => setRetry((n) => n + 1)}
        />
      </div>

      {otherCourses.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-6 text-2xl text-(--ink)">More Courses by {course.instructorName}</h2>
          <CourseCarousel courses={otherCourses} />
        </section>
      )}
    </div>
  );
}

export default function CourseDetail() {
  return (
    <PageErrorBoundary pageName="Course Detail">
      <CourseDetailContent />
    </PageErrorBoundary>
  );
}
