import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { type CourseSummary } from "@/components/CourseCard";
import CourseCarousel from "@/components/CourseCarousel";
import CourseReviews from "@/components/CourseReviews";
import ErrorState from "@/components/ErrorState";
import PageErrorBoundary from "@/components/PageErrorBoundary";
import { useAuth } from "@/context/AuthContext";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import { addBreadcrumb } from "@/lib/sentry";
import { Skeleton } from "@/components/ui/skeleton";
import { BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { deleteCourse, getAllPublishedCourses, getCourseById } from "@/services/courseService";
import { checkEnrollment, enrollStudent, withdrawStudent } from "@/services/enrollmentService";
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

const LABEL = "text-[0.875rem] font-medium text-(--text-secondary)";
const VALUE = "text-[0.95rem] font-semibold text-(--text-primary)";
const SCHEDULE =
  "my-8 max-w-[1200px] rounded-xl border-2 border-[#e2e8f0] bg-[#f8fafc] p-6 dark:border-[#334155] dark:bg-[#1e293b]";
const SCHEDULE_TITLE =
  "mb-4 flex items-center gap-2 text-[1.125rem] font-semibold text-(--text-primary)";
const POPUP_BTN =
  "cursor-pointer rounded-md border-none px-6 py-3 font-medium transition-all duration-200";

const showDate = (d: string) => new Date(d).toLocaleDateString("en-US");

function Schedule({ course }: { course: Course }) {
  if (course.isSelfPaced) return null;

  if (course.course_type === "one-on-one") {
    return (
      <div className={SCHEDULE}>
        <h3 className={SCHEDULE_TITLE}>📅 Course Schedule</h3>
        <div className="rounded-lg bg-white p-4 text-center dark:bg-[#1e293b]">
          <p className="m-0 text-[0.95rem] leading-[1.5] text-(--text-secondary)">
            📝 Schedule to be discussed between instructor and student after enrollment
          </p>
        </div>
      </div>
    );
  }
  if (course.course_type !== "group") return null;

  const converted = !!course.timezone && !isSameTimezone(course.timezone, getUserTimezone());
  const items = [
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
            <span className="ml-2 text-[0.85em] text-[#666]">(converted to your timezone)</span>
          )}
        </>
      ) : (
        "Not set"
      ),
    ],
    ["Duration:", `${course.session_duration} minutes`],
    ["Frequency:", course.frequency || "weekly"],
  ] as const;

  return (
    <div className={SCHEDULE}>
      <h3 className={SCHEDULE_TITLE}>📅 Course Schedule</h3>
      <div className="grid grid-cols-[repeat(4,1fr)] gap-6 border-b border-[#e2e8f0] pb-4 max-md:grid-cols-[repeat(2,1fr)] max-md:gap-4 dark:border-[#334155]">
        {items.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1">
            <span className={LABEL}>{label}</span>
            <span className={VALUE}>{value}</span>
          </div>
        ))}
      </div>
      {course.start_date && (
        <div className="flex flex-wrap items-center gap-3 pt-4">
          <span className={LABEL}>Start Date:</span>
          <span className={VALUE}>{showDate(course.start_date)}</span>
          {course.has_end_date && course.end_date && (
            <>
              <span className={cn(LABEL, "ml-6")}>End Date:</span>
              <span className={VALUE}>{showDate(course.end_date)}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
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
      <div className="mx-auto max-w-[1200px]">
        <p role="status" className="sr-only">
          Loading course...
        </p>
        <div
          aria-hidden="true"
          className="mb-12 grid grid-cols-[1fr_400px] gap-12 max-tablet:grid-cols-1"
        >
          <div className="flex flex-col gap-6">
            <Skeleton className="h-9 w-32 rounded-[2rem]" />
            <Skeleton className="h-12 w-3/4" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-2/3" />
            </div>
            <div className="flex flex-col gap-6">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-4 w-1/3" />
              ))}
            </div>
          </div>
          <div className="flex h-fit flex-col gap-6 rounded-xl bg-(--background-light) p-8 shadow-(--shadow-lg) dark:border dark:border-[#374151] dark:bg-[#1f2937]">
            <Skeleton className="mx-auto h-12 w-28" />
            <Skeleton className="h-12 w-full" />
            <div className="flex flex-col gap-3 border-t border-(--border-color) pt-6">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-4 w-1/2" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="mx-auto max-w-[1200px]">
        <ErrorState message={error || "Course not found"} onRetry={() => setRetry((n) => n + 1)} />
      </div>
    );
  }

  const isInstructor = !!user && course.instructor_id === user.id;
  const limit = course.enrollmentLimit;
  const current = course.currentEnrollment ?? 0;
  const isFull = !!limit && current >= limit;
  const spotsLeft = limit ? limit - current : null;

  const enroll = async () => {
    if (!user) return navigate("/login", { state: { from: `/courses/${courseId}` } });
    if (isFull) return alert("Sorry, this class is full!");
    try {
      await enrollStudent(courseId, activeStudent ? null : user.id);
      setShowSuccess(true);
    } catch (err) {
      console.error("Enrollment error:", err);
      alert((err as Error).message || "Failed to enroll in course. Please try again.");
    }
  };

  const unenroll = async () => {
    if (!user || !window.confirm(`Are you sure you want to unenroll from "${course.title}"?`))
      return;
    try {
      setUnenrolling(true);
      await withdrawStudent(courseId, activeStudent?.id ?? user.id);
      setEnrolled(false);
      alert("Successfully unenrolled from the course");
    } catch (err) {
      console.error("Error unenrolling:", err);
      alert("Failed to unenroll. Please try again.");
    } finally {
      setUnenrolling(false);
    }
  };

  const removeCourse = async () => {
    if (
      !user ||
      !window.confirm(
        `Are you sure you want to delete "${course.title}"? This action cannot be undone.`,
      )
    )
      return;
    try {
      await deleteCourse(courseId, user.id);
      alert("Course deleted successfully");
      navigate("/teach/dashboard");
    } catch (err) {
      console.error("Error deleting course:", err);
      alert((err as Error).message || "Failed to delete course. Please try again.");
    }
  };

  const meta = [
    <>
      👨‍🏫 Instructor:{" "}
      <Link
        to={`/instructor/${course.instructor_id}`}
        className="font-semibold text-(--primary-color) no-underline transition-all duration-200 hover:text-(--secondary-color) hover:underline"
      >
        {course.instructorName}
      </Link>
    </>,
    !!course.instructorExpertise?.length && (
      <>🎯 Specializes in: {course.instructorExpertise.join(", ")}</>
    ),
    ...(course.isSelfPaced
      ? [<>⏰ Self-paced (learn at your own speed)</>]
      : [
          <>📅 {course.sessionDuration} min sessions</>,
          <>
            🔄{" "}
            {course.sessionFrequency &&
              course.sessionFrequency.charAt(0).toUpperCase() + course.sessionFrequency.slice(1)}
          </>,
        ]),
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-[1200px]">
      <div className="mb-12 grid grid-cols-[1fr_400px] gap-12 max-tablet:grid-cols-1">
        <div className="flex flex-col gap-6">
          <div className="inline-block w-fit rounded-[2rem] bg-(--primary-color) px-4 py-2 text-[0.875rem] font-semibold text-white uppercase">
            {course.category}
          </div>
          <h1 className="text-[2.5rem] leading-[1.2] font-bold text-(--text-primary) max-tablet:text-[2rem]">
            {course.title}
          </h1>
          <p className="text-[1.125rem] leading-[1.6] text-(--text-secondary)">
            {course.description}
          </p>
          {/* the items got hero styles from elsewhere, only the inner text shows */}
          <div className="mb-4 flex flex-col gap-6">
            {meta.map((m, i) => (
              <div
                key={i}
                className="flex items-center gap-2 text-[0.95rem] leading-[1.6] text-white opacity-95"
              >
                <span className="block text-[14px] leading-[1.6] text-(--text-secondary)">{m}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="sticky top-[100px] h-fit rounded-xl bg-(--background-light) p-8 shadow-(--shadow-lg) max-tablet:static dark:border dark:border-[#374151] dark:bg-[#1f2937]">
          <div className="mb-6 text-center text-[2.5rem] font-bold text-(--primary-color)">
            {course.price === 0 ? "Free" : `$${course.price}`}
          </div>

          {!!limit && (
            <div className="mb-6">
              <div className="mb-2 h-2 overflow-hidden rounded-2xl bg-[#e5e7eb] dark:bg-[#334155]">
                <div
                  className="h-full bg-(--primary-color) transition-[width] duration-300"
                  style={{ width: `${(current / limit) * 100}%` }}
                />
              </div>
              <div className="text-center text-[0.875rem] text-(--text-secondary)">
                {current} / {limit} students enrolled
                {!isFull && spotsLeft !== null && spotsLeft <= 5 && (
                  <span className="font-semibold text-[#f59e0b]">
                    {" "}
                    • Only {spotsLeft} spots left!
                  </span>
                )}
              </div>
            </div>
          )}

          {isInstructor ? (
            <>
              <button
                type="button"
                onClick={() => navigate(`/teach/course/${courseId}/manage`)}
                className={cn(BTN_PRIMARY, "w-full")}
              >
                Manage Course
              </button>
              <button
                type="button"
                onClick={removeCourse}
                className={cn(BTN_DANGER, "mt-2 w-full")}
              >
                Delete Course
              </button>
            </>
          ) : enrolled ? (
            <button
              type="button"
              onClick={unenroll}
              disabled={unenrolling}
              className="group relative w-full overflow-hidden p-3.5 text-[1rem] transition-all duration-300 hover:border-[#dc2626] hover:bg-[#dc2626] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="transition-opacity duration-300 group-hover:opacity-0">
                ✓ Enrolled
              </span>
              <span className="pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 opacity-0 transition-opacity duration-300 group-hover:pointer-events-auto group-hover:opacity-100">
                {unenrolling ? "Unenrolling..." : "Unenroll"}
              </span>
            </button>
          ) : isFull ? (
            <button
              type="button"
              disabled
              className={cn(BTN_SECONDARY, "w-full cursor-not-allowed opacity-50")}
            >
              Class Full
            </button>
          ) : (
            <button type="button" onClick={enroll} className={cn(BTN_PRIMARY, "w-full")}>
              Enroll Now
            </button>
          )}

          <div className="mt-6 flex flex-col gap-3 border-t border-(--border-color) pt-6">
            {["✓ Live classes", "✓ Online feedback", "✓ Instructor support"].map((f) => (
              <div key={f} className="text-[0.875rem] text-(--text-secondary)">
                {f}
              </div>
            ))}
          </div>
        </div>
      </div>

      <Schedule course={course} />

      {showSuccess && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50">
          <div className="w-[90%] max-w-[500px] animate-in rounded-xl bg-white p-8 text-center shadow-[0_10px_30px_rgba(0,0,0,0.2)] duration-300 fade-in-0 slide-in-from-top-5 zoom-in-95 dark:bg-[#1f2937] dark:text-[#f9fafb] [&_p]:mb-4 [&_p]:leading-[1.5]">
            <div className="mb-4 text-[3rem]">🎉</div>
            <h2 className="mb-4 text-[#2d5a27] dark:text-[#86efac]">Enrollment Successful!</h2>
            <p>
              <strong>
                {activeStudent
                  ? `${activeStudent.first_name} has been enrolled`
                  : "You have been enrolled"}
              </strong>{" "}
              in <strong>{course.title}</strong>
            </p>
            <p className="text-[0.9rem] text-[#666] dark:text-[#9ca3af]">
              {activeStudent
                ? `${activeStudent.first_name} can now access the course materials and join sessions.`
                : "You can now access the course materials and join sessions."}
            </p>
            <div className="mt-6 flex justify-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setShowSuccess(false);
                  navigate("/learn/my-courses");
                }}
                className={cn(POPUP_BTN, "bg-[#2d5a27] text-white hover:bg-[#1e3d1a]")}
              >
                View My Courses
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSuccess(false);
                  navigate("/courses");
                }}
                className={cn(
                  POPUP_BTN,
                  "bg-[#f5f5f5] text-[#333] hover:bg-[#e0e0e0] dark:bg-[#374151] dark:text-[#e5e7eb] dark:hover:bg-[#4b5563]",
                )}
              >
                Continue Browsing
              </button>
            </div>
          </div>
        </div>
      )}

      <CourseReviews
        courseId={courseId}
        isEnrolled={enrolled}
        onReviewSubmitted={() => setRetry((n) => n + 1)}
      />

      {otherCourses.length > 0 && (
        <div className="mt-16 border-t-2 border-(--border-color) py-12 max-md:mt-8 max-md:py-8">
          <h2 className="mb-8 text-[1.75rem] font-bold text-(--text-primary) max-md:mb-6 max-md:text-[1.5rem]">
            More Courses by {course.instructorName}
          </h2>
          <CourseCarousel courses={otherCourses} />
        </div>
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
