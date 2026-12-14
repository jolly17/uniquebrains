import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import { useCourse } from "@/apis/courses";
import { useCourseEnrollments, useCourseSessions } from "@/apis/teaching";
import BackButton from "@/components/BackButton";
import CourseTabs from "@/components/CourseTabs";
import { StatGrid } from "@/components/Dashboard";
import { InstructorHomework } from "@/components/homework/instructor-homework";
import { PageContainer, PageDescription, PageHeader, PageTitle } from "@/components/page";
import { InstructorResources } from "@/components/resources/instructor-resources";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import CourseChat from "@/pages/course-chat";
import CourseStudents from "@/pages/CourseStudents";
import ManageSessions from "@/pages/manage-sessions";
import { DetailsTab } from "./components/details-tab";
import { ManageCourseSkeleton } from "./components/manage-course-skeleton";
import { TABS } from "./constants";
import type { Course } from "./types";

export default function ManageCourse() {
  const { courseId = "" } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const courseQuery = useCourse(courseId);
  const sessionsQuery = useCourseSessions(courseId, user?.id);
  const enrollmentsQuery = useCourseEnrollments(courseId, user?.id);
  const tab = params.get("tab") || "details";

  const course: Course | undefined = courseQuery.data;
  const { data: sessions } = sessionsQuery;
  const { data: enrolled } = enrollmentsQuery;
  // enrollments only load for the owner, so nothing shows before they do
  const failed = [courseQuery, sessionsQuery, enrollmentsQuery].some((q) => q.isError && !q.data);

  if (!failed && (!course || !sessions || !enrolled)) {
    return <ManageCourseSkeleton />;
  }

  if (failed || !course || !sessions || !enrolled) {
    return (
      <PageContainer>
        <div className="flex flex-col items-center gap-4 p-12 text-center">
          <p>{failed ? "Failed to load course" : "Course not found"}</p>
          <Button type="button" onClick={() => navigate("/instructor/dashboard")}>
            Back to dashboard
          </Button>
        </div>
      </PageContainer>
    );
  }

  const limit = Number(course.enrollment_limit) || 0;
  const now = new Date();
  // pending requests hold a seat but aren't students yet
  const students = enrolled.filter((e) => e.status !== "pending");

  return (
    <PageContainer>
      <BackButton to="/instructor/dashboard" label="Back to dashboard" />
      <PageHeader>
        <div className="min-w-0">
          <PageTitle>{course.title}</PageTitle>
          <PageDescription>Manage your course content and students</PageDescription>
        </div>
      </PageHeader>

      <StatGrid
        className="mb-8"
        stats={[
          [students.length, "Enrolled students"],
          [limit > 0 ? Math.max(0, limit - enrolled.length) : "∞", "Spots remaining"],
          [sessions.filter((s) => new Date(s.session_date) > now).length, "Upcoming sessions"],
        ]}
      />

      <CourseTabs tabs={TABS} active={tab} onChange={(next) => setParams({ tab: next })} />

      <div className="min-h-[400px]">
        {tab === "details" && <DetailsTab course={course} />}
        {tab === "sessions" && <ManageSessions />}
        {tab === "students" && <CourseStudents course={course} />}
        {tab === "homework" && <InstructorHomework courseId={courseId} />}
        {tab === "resources" && <InstructorResources courseId={courseId} />}
        {tab === "chat" && <CourseChat course={course} />}
      </div>
    </PageContainer>
  );
}
