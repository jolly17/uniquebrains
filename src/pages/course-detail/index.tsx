import { useEffect, useEffectEvent, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import {
  useCourse,
  useEnroll,
  useEnrollment,
  usePublishedCourses,
  useWithdraw,
} from "@/apis/courses";
import { useArchiveCourse } from "@/apis/professional";
import { type CourseSummary } from "@/components/CourseCard";
import CourseCarousel from "@/components/CourseCarousel";
import CourseReviews from "@/components/CourseReviews";
import { ShareMenu } from "@/components/community/ShareMenu";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import ErrorState from "@/components/ErrorState";
import { PageField } from "@/components/page/PageField";
import PageErrorBoundary from "@/components/PageErrorBoundary";
import SaveButton from "@/components/SaveButton";
import SEO from "@/components/SEO";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import { addBreadcrumb } from "@/lib/sentry";
import { section } from "@/lib/sections";
import { formatPrice } from "@/lib/pricing";
import { HEADING } from "@/lib/styles";
import { cn } from "cn";
import { getCategoryLabel } from "@/utils/courseImageGenerator";
import { trackEvent } from "@/utils/analytics";
import { resetMetaTags, updateCourseMetaTags } from "@/utils/metaTags";

import { AboutTab } from "./components/about-tab";
import { CourseDetailSkeleton } from "./components/course-detail-skeleton";
import { EnrollSidebar } from "./components/enroll-sidebar";
import { GatedTabs } from "./components/gated-tabs";
import { WaitlistButton } from "./components/waitlist-button";
import { TABS } from "./constants";
import { type Course } from "./types";

function courseJsonLd(course: Course) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    ...(course.description && { description: course.description }),
    url: `https://uniquebrains.org/courses/${course.id}`,
    provider: {
      "@type": "Organization",
      name: "UniqueBrains",
      sameAs: "https://uniquebrains.org",
    },
    isAccessibleForFree: !course.price || course.price === 0,
  };
}

function CourseDetailContent() {
  const { courseId = "" } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [showSuccess, setShowSuccess] = useState(false);
  const [confirming, setConfirming] = useState<"unenroll" | "archive" | null>(null);

  const studentId = user?.id;
  const { data, isLoading, error, refetch } = useCourse(courseId);
  const course = data as Course | undefined;
  const { data: enrollment, isSuccess: checked } = useEnrollment(courseId, studentId);
  const enrolled = enrollment?.status === "active" || enrollment?.status === "completed";
  const pending = enrollment?.status === "pending";
  const { data: moreData } = usePublishedCourses(course?.instructor_id, !!course?.instructor_id);
  const otherCourses = ((moreData ?? []) as CourseSummary[]).filter((c) => c.id !== courseId);
  const enroll = useEnroll(courseId);
  const withdraw = useWithdraw(courseId);
  const archive = useArchiveCourse();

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

  const join = () => {
    const event = { course_id: courseId, paid: (course?.price ?? 0) > 0 };
    enroll.mutate(studentId!, {
      onSuccess: (made) => {
        trackEvent("enroll_success", event);
        if (made.status === "pending") toast.success("Request sent. See how to pay.");
        else setShowSuccess(true);
      },
      onError: (err) => toast.error(err.message || "Failed to enroll in course. Please try again."),
    });
  };

  // finishes an "Enroll now" clicked while signed out. kept in storage so a link can't fake it
  const intent = `enroll:${courseId}`;
  const resume = useEffectEvent(() => {
    const at = Number(localStorage.getItem(intent));
    localStorage.removeItem(intent);
    const full = !!course!.enrollmentLimit && course!.currentEnrollment! >= course!.enrollmentLimit;
    const own = course!.instructor_id === user!.id;
    if (!enrollment && !full && !own && Date.now() - at < 60 * 60 * 1000) join();
  });
  const ready = !!user && !!course && checked;
  useEffect(() => {
    if (ready) resume();
  }, [ready, courseId]);

  if (isLoading) {
    return <CourseDetailSkeleton />;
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
  const tab = TABS.some(([k]) => k === params.get("tab")) ? params.get("tab")! : "about";

  const onEnroll = () => {
    const event = { course_id: courseId, paid: course.price > 0 };
    trackEvent("enroll_click", event);
    if (!user) {
      trackEvent("enroll_blocked_login", event);
      localStorage.setItem(intent, String(Date.now()));
      return navigate("/login", { state: { from: `/courses/${courseId}` } });
    }
    join();
  };

  const onUnenroll = () => {
    withdraw.mutate(studentId!, {
      onSuccess: () => {
        setConfirming(null);
        setShowSuccess(false);
        toast.success(pending ? "Request cancelled" : "Successfully unenrolled from the course");
      },
      onError: () => toast.error("Failed to unenroll. Please try again."),
    });
  };

  const isArchived = course.status === "archived";

  const onArchive = () => {
    if (!user) return;
    archive.mutate(
      { courseId, archived: !isArchived },
      {
        onSuccess: () => setConfirming(null),
        onError: (err) => toast.error(err.message || "Failed to update course. Please try again."),
      },
    );
  };

  const enrollButton = isFull ? (
    <WaitlistButton courseId={courseId} />
  ) : (
    <Button size="pill" onClick={onEnroll} disabled={enroll.isPending}>
      {course.price > 0 ? "Request a place" : "Enroll now"}
    </Button>
  );

  return (
    <>
      <SEO
        title={`${course.title} | UniqueBrains`}
        description={course.description?.slice(0, 160) || "Join this course on UniqueBrains"}
        jsonLd={courseJsonLd(course)}
      />
      {confirming === "unenroll" && (
        <ConfirmDialog
          title={pending ? "Cancel your request?" : "Leave this course?"}
          confirmLabel={pending ? "Cancel request" : "Unenroll"}
          busyLabel={pending ? "Cancelling..." : "Unenrolling..."}
          busy={withdraw.isPending}
          onCancel={() => setConfirming(null)}
          onConfirm={onUnenroll}
        >
          {pending
            ? `Your place in "${course.title}" will be given up. If you've already paid, contact the instructor first.`
            : `You'll stop getting session updates for "${course.title}". You can enrol again later.`}
        </ConfirmDialog>
      )}
      {confirming === "archive" && (
        <ConfirmDialog
          title={isArchived ? "Restore this course?" : "Archive this course?"}
          confirmLabel={isArchived ? "Restore" : "Archive"}
          busyLabel={isArchived ? "Restoring..." : "Archiving..."}
          busy={archive.isPending}
          onCancel={() => setConfirming(null)}
          onConfirm={onArchive}
        >
          {isArchived
            ? `"${course.title}" will be published again so students can enroll.`
            : `"${course.title}" will be hidden from new enrollments. Existing students and reviews stay intact.`}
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
        <ShareMenu
          url={`${window.location.origin}/courses/${courseId}`}
          text={course.title}
          type="course"
        />
        <SaveButton courseId={courseId} />
      </PageField>

      <div className="mx-auto grid max-w-page items-start gap-8 px-6 py-10 max-lg:pb-24 md:px-12 md:py-14 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Tabs
          value={tab}
          onValueChange={(v) => setParams(v === "about" ? {} : { tab: v }, { replace: true })}
          className="min-w-0 gap-7"
        >
          <TabsList className="h-auto max-w-full justify-start self-start overflow-x-auto rounded-full p-1 max-sm:flex-wrap max-sm:rounded-3xl">
            {TABS.map(([key, label]) => (
              <TabsTrigger
                key={key}
                value={key}
                className="rounded-full px-3 py-2 text-sm font-bold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground sm:px-5 sm:text-base pointer-coarse:min-h-11"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          <AboutTab course={course} />

          <GatedTabs
            course={course}
            courseId={courseId}
            enrolled={enrolled}
            pending={pending}
            isInstructor={isInstructor}
            enrollButton={enrollButton}
          />
        </Tabs>

        <EnrollSidebar
          course={course}
          courseId={courseId}
          enrolled={enrolled}
          requestedAt={pending ? enrollment?.enrolled_at : undefined}
          isInstructor={isInstructor}
          isFull={isFull}
          enrollButton={enrollButton}
          withdrawing={withdraw.isPending}
          showSuccess={showSuccess}
          onUnenroll={() => setConfirming("unenroll")}
          onArchive={() => setConfirming("archive")}
          onDismissSuccess={() => setShowSuccess(false)}
        />
      </div>

      {!isInstructor && !enrolled && !pending && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t-2 border-edge bg-background px-5 py-3 lg:hidden">
          <span className="text-xl font-extrabold">
            {formatPrice(course.price, course.currency)}
          </span>
          {enrollButton}
        </div>
      )}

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
