import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import BackButton from "@/components/BackButton";
import { Options } from "@/components/CourseForm";
import { StatGrid } from "@/components/Dashboard";
import TimeInput from "@/components/TimeInput";
import { Skeleton } from "@/components/ui/skeleton";
import ComingSoonBanner from "@/components/ComingSoonBanner";
import CourseTabs from "@/components/CourseTabs";
import { useAuth } from "@/context/AuthContext";
import { AGE_GROUPS, CATEGORIES, TIMEZONES, WEEKDAYS, toggle } from "@/lib/courseForm";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { getCourseById, updateCourse } from "@/services/courseService";
import { getCourseSessions } from "@/services/sessionService";
import { getCourseEnrollments } from "@/services/enrollmentService";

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
  ["details", "📋 Course Details"],
  ["sessions", "📅 Sessions"],
  ["students", "👥 Students"],
  ["homework", "📝 Homework"],
  ["resources", "📚 Resources"],
  ["chat", "💬 Chat"],
] as const;

const FREQUENCIES: [string, string][] = [
  ["weekly", "Weekly"],
  ["biweekly", "Bi-weekly (Every 2 weeks)"],
  ["never", "Never (One-time event)"],
];

const PAGE = "mx-auto max-w-[1200px] p-8 max-md:p-4";
const INPUT =
  "rounded-lg border border-[#d1d5db] p-3 text-[1rem] font-[inherit] focus:border-[#3b82f6] focus:shadow-[0_0_0_3px_rgba(59,130,246,0.1)] focus:outline-none dark:border-[#374151] dark:bg-[#1f2937] dark:text-[#f9fafb]";
const ROW = "grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-6 max-md:grid-cols-1";
const HINT = "mt-1 text-[0.875rem] text-[#6b7280]";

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

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[0.9rem] font-semibold text-[#374151] dark:text-[#e5e7eb]">
        {label}
      </label>
      {children}
    </div>
  );
}

const Value = ({ children }: { children: ReactNode }) => (
  <p className="m-0 text-[1rem] text-[#6b7280]">{children}</p>
);

function DetailsTab({
  course,
  onSaved,
}: {
  course: Course;
  onSaved: (course: Course, scheduleChanged: boolean) => Promise<void>;
}) {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => toDraft(course));
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const save = async () => {
    if (!user) return;
    if (!draft.title || !draft.description) return alert("Please fill in title and description");
    try {
      const scheduleChanged =
        draft.sessionTime !== course.session_time ||
        draft.sessionDuration !== course.session_duration ||
        JSON.stringify(draft.selectedDays) !== JSON.stringify(course.selected_days) ||
        draft.endDate !== course.end_date ||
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
      alert(
        scheduleChanged
          ? "Course details updated successfully! All future sessions have been updated to match the new schedule."
          : "Course details updated successfully!",
      );
    } catch (err) {
      console.error("Error updating course details:", err);
      alert("Failed to update course details");
    }
  };

  const cancel = () => {
    setDraft(toDraft(course));
    setEditing(false);
  };

  const frequencyLabel = FREQUENCIES.find(([v]) => v === (course.frequency || "weekly"))?.[1];

  return (
    <div className="rounded-lg bg-white p-8 shadow-[0_1px_3px_rgba(0,0,0,0.1)] dark:bg-[#1f2937]">
      <div className="mb-8 flex items-center justify-between border-b-2 border-[#e5e7eb] pb-4 max-md:flex-col max-md:gap-4 dark:border-[#374151]">
        <h2 className="m-0 text-[1.5rem] font-bold text-[#111827] dark:text-[#f9fafb]">
          Course Information
        </h2>
        {editing ? (
          <div className="flex gap-2">
            <button type="button" onClick={save} className={BTN_PRIMARY}>
              Save Changes
            </button>
            <button type="button" onClick={cancel} className={BTN_SECONDARY}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setEditing(true)} className={BTN_PRIMARY}>
            Edit Details
          </button>
        )}
      </div>

      <div className="flex flex-col gap-6">
        <Detail label="Course Title">
          {editing ? (
            <input
              type="text"
              value={draft.title}
              onChange={(e) => set({ title: e.target.value })}
              className={INPUT}
            />
          ) : (
            <Value>{course.title}</Value>
          )}
        </Detail>

        <Detail label="Description">
          {editing ? (
            <textarea
              value={draft.description}
              onChange={(e) => set({ description: e.target.value })}
              rows={4}
              className={cn(INPUT, "min-h-[100px] resize-y")}
            />
          ) : (
            <Value>{course.description}</Value>
          )}
        </Detail>

        <div className={ROW}>
          <Detail label="Category">
            {editing ? (
              <select
                value={draft.category}
                onChange={(e) => set({ category: e.target.value })}
                className={INPUT}
              >
                <Options list={CATEGORIES} />
              </select>
            ) : (
              <Value>{course.category}</Value>
            )}
          </Detail>
          <Detail label="Age Group">
            {editing ? (
              <select
                value={draft.ageGroup}
                onChange={(e) => set({ ageGroup: e.target.value })}
                className={INPUT}
              >
                <Options list={AGE_GROUPS} />
              </select>
            ) : (
              <Value>{course.age_group}</Value>
            )}
          </Detail>
          <Detail label="Max Students">
            {editing ? (
              <input
                type="number"
                value={draft.enrollmentLimit}
                onChange={(e) => set({ enrollmentLimit: e.target.value })}
                min="1"
                placeholder="Unlimited"
                className={INPUT}
              />
            ) : (
              <Value>{course.enrollment_limit || "Unlimited"}</Value>
            )}
          </Detail>
        </div>

        <h3 className="mt-8 mb-4 text-[1.17em] font-bold text-(--text-primary)">Schedule</h3>

        <div className={ROW}>
          <Detail label="Session Time">
            {editing ? (
              <TimeInput
                name="sessionTime"
                value={draft.sessionTime}
                onChange={(e) => set({ sessionTime: e.target.value })}
              />
            ) : (
              <Value>{course.session_time || "Not set"}</Value>
            )}
          </Detail>
          <Detail label="Duration (minutes)">
            {editing ? (
              <select
                value={draft.sessionDuration}
                onChange={(e) => set({ sessionDuration: e.target.value })}
                className={INPUT}
              >
                <option value="">Select duration</option>
                {[15, 30, 45, 60].map((m) => (
                  <option key={m} value={m}>{`${m} minutes`}</option>
                ))}
              </select>
            ) : (
              <Value>{`${course.session_duration} minutes`}</Value>
            )}
          </Detail>
          <Detail label="Timezone">
            {editing ? (
              <select
                value={draft.timezone}
                onChange={(e) => set({ timezone: e.target.value })}
                className={INPUT}
              >
                <Options list={TIMEZONES} />
              </select>
            ) : (
              <Value>{course.timezone || "Not set"}</Value>
            )}
          </Detail>
        </div>

        <Detail label="Days">
          {editing ? (
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => {
                const on = draft.selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => set({ selectedDays: toggle(draft.selectedDays, day) })}
                    className={cn(
                      "cursor-pointer rounded-lg border-2 px-4 py-2 text-[0.9rem] font-medium",
                      on
                        ? "border-[#3b82f6] bg-[#3b82f6] text-white"
                        : "border-[#d1d5db] bg-white text-[#374151]",
                    )}
                  >
                    {day.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          ) : (
            <Value>{course.selected_days?.join(", ") || "Not set"}</Value>
          )}
        </Detail>

        <Detail label="Repeat Every">
          {editing ? (
            <>
              <select
                value={draft.frequency}
                onChange={(e) => set({ frequency: e.target.value })}
                className={INPUT}
              >
                <Options list={FREQUENCIES} />
              </select>
              <p className={HINT}>
                {draft.frequency === "never"
                  ? "💡 One session will be created for each selected day above"
                  : '💡 Choose "Never" for single-session workshops'}
              </p>
            </>
          ) : (
            <Value>{frequencyLabel}</Value>
          )}
        </Detail>

        <Detail label="End Date (Optional)">
          {editing ? (
            <>
              <input
                type="date"
                value={draft.endDate}
                onChange={(e) => set({ endDate: e.target.value })}
                className={INPUT}
              />
              <p className={HINT}>💡 Leave empty for ongoing course</p>
            </>
          ) : (
            <Value>
              {course.end_date ? new Date(course.end_date).toLocaleDateString("en-US") : "Ongoing"}
            </Value>
          )}
        </Detail>

        <Detail label="Meeting Link">
          {editing ? (
            <input
              type="url"
              value={draft.meetingLink}
              onChange={(e) => set({ meetingLink: e.target.value })}
              placeholder="https://zoom.us/j/... or https://meet.google.com/..."
              className={INPUT}
            />
          ) : (
            <Value>{course.meeting_link || "Not set"}</Value>
          )}
        </Detail>
      </div>
    </div>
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

  if (loading) {
    return (
      <div className={PAGE}>
        <p role="status" className="sr-only">
          Loading course...
        </p>
        <div aria-hidden="true">
          <div className="mb-8 flex flex-col gap-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-5 w-72" />
          </div>
          <div className="mb-8 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-6 max-md:grid-cols-1 max-md:gap-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
          <div className="mb-8 flex gap-2">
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
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className={PAGE}>
        <div className="flex flex-col items-center gap-4 p-12 text-center">
          <p>{error || "Course not found"}</p>
          <button
            type="button"
            onClick={() => navigate("/instructor/dashboard")}
            className={BTN_PRIMARY}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const limit = Number(course.enrollment_limit) || 0;
  const now = new Date();

  return (
    <div className={PAGE}>
      <div className="mb-8">
        <BackButton to="/instructor/dashboard" label="Back to Dashboard" />
        <h1 className="mb-2 text-[2rem] font-bold text-(--text-primary)">{course.title}</h1>
        <p className="text-[1rem] text-(--text-secondary) max-md:text-[0.875rem]">
          Manage your course content and students
        </p>
      </div>

      <StatGrid
        className="mb-8 grid-cols-[repeat(auto-fit,minmax(200px,1fr))] text-[0.875rem] text-(--text-secondary)"
        stats={[
          [enrolled.length, "Enrolled Students"],
          [limit > 0 ? Math.max(0, limit - enrolled.length) : "∞", "Spots Remaining"],
          [sessions.filter((s) => new Date(s.session_date) > now).length, "Upcoming Sessions"],
        ]}
      />

      <CourseTabs tabs={TABS} active={tab} onChange={(next) => setParams({ tab: next })} />

      <div className="min-h-[400px]">
        {tab === "details" && (
          <DetailsTab
            course={course}
            onSaved={async (next, scheduleChanged) => {
              setCourse(next);
              if (scheduleChanged) await loadSessions();
            }}
          />
        )}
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
    </div>
  );
}
