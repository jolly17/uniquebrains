import { useState, type ReactNode } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { useCourse } from "@/apis/courses";
import { useCourseEnrollments, useCourseSessions, useSaveCourseDetails } from "@/apis/teaching";
import BackButton from "@/components/BackButton";
import ComingSoonBanner from "@/components/ComingSoonBanner";
import { FormField } from "@/components/common/FormField";
import CourseTabs from "@/components/CourseTabs";
import { DayPicker, FIELD_GRID, SelectField } from "@/components/CourseForm";
import { StatGrid } from "@/components/Dashboard";
import { PageContainer, PageDescription, PageHeader, PageTitle } from "@/components/page";
import TimeInput from "@/components/TimeInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { AGE_GROUPS, CATEGORIES, DURATIONS, FREQUENCIES, TIMEZONES } from "@/lib/courseForm";
import { CARD, HEADING } from "@/lib/styles";
import { cn } from "@/lib/utils";
import ManageSessions from "./ManageSessions";
import CourseStudents from "./CourseStudents";
import CourseChat from "./CourseChat";

type Course = {
  id: string;
  title: string;
  description?: string | null;
  category?: string | null;
  course_type?: string | null;
  age_group?: string | null;
  enrollment_limit?: number | string | null;
  session_duration?: number | string | null;
  session_time?: string | null;
  selected_days?: string[] | null;
  timezone?: string | null;
  meeting_link?: string | null;
  end_date?: string | null;
  frequency?: string | null;
};

const TABS = [
  ["details", "📋 Course details"],
  ["sessions", "📅 Sessions"],
  ["students", "👥 Students"],
  ["homework", "📝 Homework"],
  ["resources", "📚 Resources"],
  ["chat", "💬 Chat"],
] as const;

const toDraft = (c: Course) => ({
  title: c.title || "",
  description: c.description || "",
  category: c.category || "",
  ageGroup: c.age_group || "",
  enrollmentLimit: c.enrollment_limit || "",
  sessionDuration: c.session_duration || "",
  sessionTime: c.session_time || "",
  selectedDays: c.selected_days || [],
  timezone: c.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
  meetingLink: c.meeting_link || "",
  endDate: c.end_date || "",
  frequency: c.frequency || "weekly",
});
type Draft = ReturnType<typeof toDraft>;

const Value = ({ children }: { children: ReactNode }) => (
  <p className="text-base break-words text-muted-foreground">{children}</p>
);

function DetailsTab({ course }: { course: Course }) {
  const { user } = useAuth();
  const update = useSaveCourseDetails(course.id);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => toDraft(course));
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  // select fields report { name, value }, the draft is keyed the same way
  const change = (e: { target: { name: string; value: string } }) =>
    set({ [e.target.name]: e.target.value });

  const edit = () => {
    setDraft(toDraft(course));
    setEditing(true);
  };

  const save = () => {
    if (!user) return;
    if (!draft.title || !draft.description)
      return toast.error("Please fill in title and description");
    const scheduleChanged =
      draft.sessionTime !== course.session_time ||
      draft.sessionDuration !== course.session_duration ||
      JSON.stringify(draft.selectedDays) !== JSON.stringify(course.selected_days) ||
      draft.endDate !== course.end_date ||
      draft.frequency !== course.frequency;

    const updates = {
      title: draft.title,
      description: draft.description,
      category: draft.category,
      age_group: draft.ageGroup,
      session_duration: draft.sessionDuration,
      session_time: draft.sessionTime,
      selected_days: draft.selectedDays,
      timezone: draft.timezone,
      meeting_link: draft.meetingLink,
      frequency: draft.frequency,
      enrollment_limit: draft.enrollmentLimit || null,
      end_date: draft.endDate || null,
    };
    update.mutate(
      { updates, userId: user.id, scheduleChanged },
      { onSuccess: () => setEditing(false) },
    );
  };

  const cancel = () => {
    setDraft(toDraft(course));
    setEditing(false);
  };

  const frequencyLabel = FREQUENCIES.find(([v]) => v === (course.frequency || "weekly"))?.[1];

  // one row: the form field while editing, the saved value otherwise
  const row = (
    name: keyof Draft & string,
    label: string,
    options: [string, string][] | null,
    shown: ReactNode,
    hint?: ReactNode,
  ) =>
    editing && options ? (
      <SelectField
        name={name}
        label={label}
        value={draft[name] as string}
        options={options}
        onChange={change}
        placeholder="Select"
        hint={hint}
      />
    ) : (
      <FormField label={label} id={name}>
        <Value>{shown}</Value>
      </FormField>
    );

  return (
    <div className={cn(CARD, "p-4 sm:p-6 md:p-8")}>
      <div className="mb-8 flex flex-col gap-4 border-b-2 border-edge pb-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className={cn(HEADING, "text-2xl")}>Course information</h2>
        {editing ? (
          <div className="flex gap-2">
            <Button type="button" onClick={save} className="flex-1 sm:flex-none">
              Save changes
            </Button>
            <Button
              type="button"
              onClick={cancel}
              variant="outline"
              className="flex-1 sm:flex-none"
            >
              Cancel
            </Button>
          </div>
        ) : (
          <Button type="button" onClick={edit}>
            Edit details
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-6">
        <FormField label="Course title" id="title">
          {editing ? (
            <Input
              id="title"
              value={draft.title}
              onChange={(e) => set({ title: e.target.value })}
              className="h-10"
            />
          ) : (
            <Value>{course.title}</Value>
          )}
        </FormField>

        <FormField label="Description" id="description">
          {editing ? (
            <Textarea
              id="description"
              value={draft.description}
              onChange={(e) => set({ description: e.target.value })}
              rows={4}
              className="min-h-28 resize-y"
            />
          ) : (
            <Value>{course.description}</Value>
          )}
        </FormField>

        <div className={cn(FIELD_GRID, "lg:grid-cols-3")}>
          {row("category", "Category", CATEGORIES, course.category)}
          {row("ageGroup", "Age group", AGE_GROUPS, course.age_group)}
          <FormField label="Max students" id="enrollmentLimit">
            {editing ? (
              <Input
                id="enrollmentLimit"
                type="number"
                value={draft.enrollmentLimit}
                onChange={(e) => set({ enrollmentLimit: e.target.value })}
                min="1"
                placeholder="Unlimited"
                className="h-10"
              />
            ) : (
              <Value>{course.enrollment_limit || "Unlimited"}</Value>
            )}
          </FormField>
        </div>

        <h3 className="mt-4 text-xl font-bold">Schedule</h3>

        <div className={cn(FIELD_GRID, "lg:grid-cols-3")}>
          <FormField label="Session time" id="sessionTime">
            {editing ? (
              <TimeInput
                name="sessionTime"
                value={draft.sessionTime}
                onChange={(e) => set({ sessionTime: e.target.value })}
              />
            ) : (
              <Value>{course.session_time || "Not set"}</Value>
            )}
          </FormField>
          {row(
            "sessionDuration",
            "Duration",
            DURATIONS,
            course.session_duration ? `${course.session_duration} minutes` : "Not set",
          )}
          {row("timezone", "Timezone", TIMEZONES, course.timezone || "Not set")}
        </div>

        <FormField label="Days" id="days">
          {editing ? (
            <DayPicker
              selected={draft.selectedDays}
              onChange={(selectedDays) => set({ selectedDays })}
            />
          ) : (
            <Value>{course.selected_days?.join(", ") || "Not set"}</Value>
          )}
        </FormField>

        {row(
          "frequency",
          "Repeat every",
          FREQUENCIES,
          frequencyLabel,
          draft.frequency === "never"
            ? "One session will be created for each selected day above"
            : 'Choose "Never" for single-session workshops',
        )}

        <FormField
          label="End date (optional)"
          id="endDate"
          hint={editing ? "Leave empty for an ongoing course" : undefined}
        >
          {editing ? (
            <Input
              id="endDate"
              type="date"
              value={draft.endDate}
              onChange={(e) => set({ endDate: e.target.value })}
              className="h-10"
            />
          ) : (
            <Value>
              {course.end_date ? new Date(course.end_date).toLocaleDateString("en-US") : "Ongoing"}
            </Value>
          )}
        </FormField>

        <FormField label="Meeting link" id="meetingLink">
          {editing ? (
            <Input
              id="meetingLink"
              type="url"
              value={draft.meetingLink}
              onChange={(e) => set({ meetingLink: e.target.value })}
              placeholder="https://zoom.us/j/... or https://meet.google.com/..."
              className="h-10"
            />
          ) : (
            <Value>{course.meeting_link || "Not set"}</Value>
          )}
        </FormField>
      </div>
    </div>
  );
}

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
    return (
      <PageContainer>
        <p role="status" className="sr-only">
          Loading course...
        </p>
        <div aria-hidden="true">
          <div className="mb-8 flex flex-col gap-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-5 w-72" />
          </div>
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
          <div className="mb-8 flex gap-2 overflow-hidden">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-11 w-28" />
            ))}
          </div>
          <div className="flex min-h-[400px] flex-col gap-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </div>
      </PageContainer>
    );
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
          [enrolled.length, "Enrolled students"],
          [limit > 0 ? Math.max(0, limit - enrolled.length) : "∞", "Spots remaining"],
          [sessions.filter((s) => new Date(s.session_date) > now).length, "Upcoming sessions"],
        ]}
      />

      <CourseTabs tabs={TABS} active={tab} onChange={(next) => setParams({ tab: next })} />

      <div className="min-h-[400px]">
        {tab === "details" && <DetailsTab course={course} />}
        {tab === "sessions" && <ManageSessions />}
        {tab === "students" && <CourseStudents course={course} />}
        {tab === "homework" && (
          <div className="py-4">
            <ComingSoonBanner featureName="homework assignments" />
          </div>
        )}
        {tab === "resources" && (
          <div className="py-4">
            <ComingSoonBanner featureName="course resources" />
          </div>
        )}
        {tab === "chat" && <CourseChat course={course} />}
      </div>
    </PageContainer>
  );
}
