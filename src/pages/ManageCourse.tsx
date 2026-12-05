import { zodResolver } from "@hookform/resolvers/zod";
import {
  Books,
  CalendarBlank,
  ChatsCircle,
  ClipboardText,
  NotePencil,
  UsersThree,
} from "@phosphor-icons/react";
import { format, parseISO } from "date-fns";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import BackButton from "@/components/BackButton";
import { DateField, DaysField, SelectField, TextField, TimeField } from "@/components/CourseForm";
import { StatGrid } from "@/components/Dashboard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { AGE_GROUPS, CATEGORIES, PANEL, TIMEZONES } from "@/lib/courseForm";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { getCourseById, updateCourse } from "@/services/courseService";
import { getCourseSessions } from "@/services/sessionService";
import { getCourseEnrollments } from "@/services/enrollmentService";

import ManageSessions from "./ManageSessions";
import CourseStudents from "./CourseStudents";
import CourseHomework from "./CourseHomework";
import CourseResources from "./CourseResources";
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
  ["details", "Course Details", ClipboardText],
  ["sessions", "Sessions", CalendarBlank],
  ["students", "Students", UsersThree],
  ["homework", "Homework", NotePencil],
  ["resources", "Resources", Books],
  ["chat", "Chat", ChatsCircle],
] as const;

const FREQUENCIES: [string, string][] = [
  ["weekly", "Weekly"],
  ["biweekly", "Bi-weekly (Every 2 weeks)"],
  ["never", "Never (One-time event)"],
];
const DURATIONS: [string, string][] = [15, 30, 45, 60].map((m) => [String(m), `${m} minutes`]);

const schema = z.object({
  title: z.string().trim().min(1, "Please fill in title and description"),
  description: z.string().trim().min(1, "Please fill in title and description"),
  category: z.string(),
  ageGroup: z.string(),
  enrollmentLimit: z.string().refine((v) => !v || Number(v) >= 1, "Must be at least 1"),
  sessionDuration: z.string(),
  sessionTime: z.string(),
  selectedDays: z.array(z.string()),
  timezone: z.string(),
  meetingLink: z.string(),
  endDate: z.string(),
  frequency: z.string(),
});
type Draft = z.infer<typeof schema>;

const toDraft = (c: Course): Draft => ({
  title: c.title || "",
  description: c.description || "",
  category: c.category || "",
  ageGroup: c.age_group || "",
  enrollmentLimit: String(c.enrollment_limit || ""),
  sessionDuration: String(c.session_duration || ""),
  sessionTime: c.session_time || "",
  selectedDays: c.selected_days || [],
  timezone: c.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
  meetingLink: c.meeting_link || "",
  endDate: c.end_date || "",
  frequency: c.frequency || "weekly",
});

const label = (list: [string, string][], v?: string | null) =>
  list.find(([value]) => value === v)?.[1] ?? v;

function Detail({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="font-extrabold text-(--ink)">{title}</dt>
      <dd className="m-0 text-(--muted-ink)">{children}</dd>
    </div>
  );
}

function DetailsTab({
  course,
  onSaved,
}: {
  course: Course;
  onSaved: (course: Course, scheduleChanged: boolean) => Promise<void>;
}) {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const form = useForm<Draft>({ resolver: zodResolver(schema), defaultValues: toDraft(course) });
  const { control } = form;
  const frequency = useWatch({ control, name: "frequency" });

  const save = async (draft: Draft) => {
    if (!user) return;
    try {
      const scheduleChanged =
        draft.sessionTime !== course.session_time ||
        draft.sessionDuration !== String(course.session_duration ?? "") ||
        JSON.stringify(draft.selectedDays) !== JSON.stringify(course.selected_days) ||
        draft.endDate !== (course.end_date ?? "") ||
        draft.frequency !== course.frequency;

      const fields = {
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
      };
      await updateCourse(
        course.id,
        {
          ...fields,
          enrollment_limit: draft.enrollmentLimit || null,
          end_date: draft.endDate || null,
        },
        user.id,
      );
      await onSaved(
        { ...course, ...fields, enrollment_limit: draft.enrollmentLimit, end_date: draft.endDate },
        scheduleChanged,
      );
      setEditing(false);
      toast.success(
        scheduleChanged
          ? "Course details updated successfully! All future sessions have been updated to match the new schedule."
          : "Course details updated successfully!",
      );
    } catch (err) {
      console.error("Error updating course details:", err);
      toast.error("Failed to update course details");
    }
  };

  const cancel = () => {
    form.reset(toDraft(course));
    setEditing(false);
  };

  return (
    <Card className={PANEL}>
      <CardHeader className="flex flex-row items-center justify-between gap-4 max-md:flex-col max-md:items-start">
        <CardTitle className="text-xl">Course Information</CardTitle>
        {editing ? (
          <div className="flex gap-3">
            <Button variant="outline" className={BTN_LIP.outline} onClick={cancel}>
              Cancel
            </Button>
            <Button
              className={BTN_LIP.default}
              onClick={form.handleSubmit(save)}
              disabled={form.formState.isSubmitting}
            >
              Save Changes
            </Button>
          </div>
        ) : (
          <Button className={BTN_LIP.default} onClick={() => setEditing(true)}>
            Edit Details
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {editing ? (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(save)} className="flex flex-col gap-6">
              <TextField control={control} name="title" label="Course Title" />
              <TextField
                control={control}
                name="description"
                label="Description"
                multiline
                rows={4}
              />
              <div className="grid grid-cols-3 gap-6 max-md:grid-cols-1">
                <SelectField
                  control={control}
                  name="category"
                  label="Category"
                  options={CATEGORIES}
                />
                <SelectField
                  control={control}
                  name="ageGroup"
                  label="Age Group"
                  options={AGE_GROUPS}
                />
                <TextField
                  control={control}
                  name="enrollmentLimit"
                  label="Max Students"
                  type="number"
                  min={1}
                  placeholder="Unlimited"
                />
              </div>
              <h3 className="mt-6">Schedule</h3>
              <div className="grid grid-cols-3 gap-6 max-md:grid-cols-1">
                <TimeField control={control} name="sessionTime" label="Session Time" />
                <SelectField
                  control={control}
                  name="sessionDuration"
                  label="Duration (minutes)"
                  options={DURATIONS}
                  placeholder="Select duration"
                />
                <SelectField
                  control={control}
                  name="timezone"
                  label="Timezone"
                  options={TIMEZONES}
                />
              </div>
              <DaysField control={control} name="selectedDays" label="Days" />
              <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
                <SelectField
                  control={control}
                  name="frequency"
                  label="Repeat Every"
                  options={FREQUENCIES}
                  hint={
                    frequency === "never"
                      ? "One session will be created for each selected day above"
                      : 'Choose "Never" for single-session workshops'
                  }
                />
                <DateField
                  control={control}
                  name="endDate"
                  label="End Date (Optional)"
                  hint="Leave empty for ongoing course"
                />
              </div>
              <TextField
                control={control}
                name="meetingLink"
                label="Meeting Link"
                type="url"
                placeholder="https://zoom.us/j/... or https://meet.google.com/..."
              />
            </form>
          </Form>
        ) : (
          <dl className="m-0 grid grid-cols-2 gap-6 max-md:grid-cols-1">
            <div className="col-span-full">
              <Detail title="Course Title">{course.title}</Detail>
            </div>
            <div className="col-span-full">
              <Detail title="Description">{course.description}</Detail>
            </div>
            <Detail title="Category">{label(CATEGORIES, course.category)}</Detail>
            <Detail title="Age Group">{course.age_group}</Detail>
            <Detail title="Max Students">{course.enrollment_limit || "Unlimited"}</Detail>
            <Detail title="Session Time">{course.session_time || "Not set"}</Detail>
            <Detail title="Duration (minutes)">
              {course.session_duration ? `${course.session_duration} minutes` : "Not set"}
            </Detail>
            <Detail title="Timezone">{label(TIMEZONES, course.timezone) || "Not set"}</Detail>
            <Detail title="Days">{course.selected_days?.join(", ") || "Not set"}</Detail>
            <Detail title="Repeat Every">{label(FREQUENCIES, course.frequency || "weekly")}</Detail>
            <Detail title="End Date (Optional)">
              {course.end_date ? format(parseISO(course.end_date), "PPP") : "Ongoing"}
            </Detail>
            <Detail title="Meeting Link">{course.meeting_link || "Not set"}</Detail>
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

export default function ManageCourse() {
  const { courseId = "" } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [sessions, setSessions] = useState<{ session_date: string }[]>([]);
  const [enrolled, setEnrolled] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const tab = params.get("tab") || "details";

  const loadSessions = useCallback(
    async () => setSessions((await getCourseSessions(courseId, user?.id ?? "")) || []),
    [courseId, user],
  );

  useEffect(() => {
    if (!courseId || !user) return;
    let live = true;
    (async () => {
      try {
        const [c, , students] = await Promise.all([
          getCourseById(courseId),
          loadSessions(),
          getCourseEnrollments(courseId, user.id),
        ]);
        if (!live) return;
        setCourse(c);
        setEnrolled(students || []);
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
  }, [courseId, user, loadSessions]);

  // old local-storage chat counter, still polled for the badge
  const readUnread = useCallback(() => {
    const stored = localStorage.getItem(`chat_${courseId}`);
    if (!stored || !user) return 0;
    return (JSON.parse(stored) as { senderRole: string; readBy: string[] }[]).filter(
      (m) => m.senderRole !== "instructor" && !m.readBy.includes(user.id),
    ).length;
  }, [courseId, user]);
  const [unread, setUnread] = useState(readUnread);

  useEffect(() => {
    const id = setInterval(() => setUnread(readUnread()), 5000);
    return () => clearInterval(id);
  }, [readUnread, tab]);

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <p className="sr-only" role="status">
          Loading course...
        </p>
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-lg">{error || "Course not found"}</p>
        <Button
          className={cn(BTN_LIP.default, BTN_LIP.lg)}
          onClick={() => navigate("/instructor/dashboard")}
        >
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const open = (next: string) => {
    setParams({ tab: next });
    if (next === "chat") setUnread(0);
  };

  const limit = Number(course.enrollment_limit) || 0;
  const now = new Date();

  return (
    <div>
      <BackButton to="/instructor/dashboard" label="Back to Dashboard" />
      <h1 className="mb-2">{course.title}</h1>
      <p className="mb-8 text-(--muted-ink)">Manage your course content and students</p>

      <StatGrid
        className="mb-10 grid-cols-[repeat(auto-fit,minmax(200px,1fr))] text-[0.9375rem] text-(--muted-ink)"
        stats={[
          [enrolled.length, "Enrolled Students"],
          [limit > 0 ? Math.max(0, limit - enrolled.length) : "∞", "Spots Remaining"],
          [sessions.filter((s) => new Date(s.session_date) > now).length, "Upcoming Sessions"],
        ]}
      />

      <Tabs value={tab} onValueChange={open} className="gap-6">
        <TabsList className="h-auto w-full justify-start overflow-x-auto">
          {TABS.map(([key, text, Icon]) => (
            <TabsTrigger key={key} value={key} className="px-4 py-2 text-base">
              <Icon aria-hidden="true" weight="duotone" />
              {text}
              {key === "chat" && unread > 0 && (
                <span className="ml-1 min-w-5 rounded-full bg-(--danger) px-1.5 text-center text-sm font-bold text-white">
                  {unread}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="details">
          <DetailsTab
            course={course}
            onSaved={async (next, scheduleChanged) => {
              setCourse(next);
              if (scheduleChanged) await loadSessions();
            }}
          />
        </TabsContent>
        <TabsContent value="sessions">
          <ManageSessions />
        </TabsContent>
        <TabsContent value="students">
          <CourseStudents course={course} />
        </TabsContent>
        <TabsContent value="homework">
          <CourseHomework />
        </TabsContent>
        <TabsContent value="resources">
          <CourseResources />
        </TabsContent>
        <TabsContent value="chat">
          <CourseChat course={course} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
