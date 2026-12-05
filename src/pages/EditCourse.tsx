import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { AUTH_FORM, AUTH_GROUP, AUTH_INPUT, AUTH_TEXT_INPUT } from "@/components/AuthShell";
import { DayPicker, FormActions, Options } from "@/components/CourseForm";
import TimeInput from "@/components/TimeInput";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { AGE_GROUPS, CATEGORIES, TIMEZONES, toggle } from "@/lib/courseForm";
import { BTN_SECONDARY } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { getCourseById, updateCourse } from "@/services/courseService";

type Form = {
  title: string;
  description: string;
  category: string;
  ageGroup: string;
  courseType: string;
  sessionDuration: string | number;
  sessionTime: string;
  timezone: string;
  enrollmentLimit: string | number;
  meetingLink: string;
  startDate: string;
  repeatEvery: string | number;
  repeatUnit: string;
  selectedDays: string[];
  endDate: string;
  hasEndDate: boolean;
};

const PAGE = "mx-auto max-w-[1200px] p-6";
const INPUT = cn(AUTH_INPUT, "bg-white p-2");
const TEXT = cn(AUTH_INPUT, AUTH_TEXT_INPUT, "p-2");
const LABEL = "mb-1 text-[0.9rem] font-medium text-[#374151] dark:text-[#e5e7eb]";
const NOTE = "mt-1 text-[0.75rem]";
const ERROR = "mb-4 rounded-lg border border-[#fecaca] bg-[#fee2e2] p-3 text-[#dc2626]";

function Group({
  label,
  htmlFor,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn(AUTH_GROUP, className)}>
      <label htmlFor={htmlFor} className={LABEL}>
        {label}
      </label>
      {children}
    </div>
  );
}

function badLink(link: string) {
  if (!link.trim()) return "";
  try {
    new URL(link);
  } catch {
    return "Please enter a valid meeting link URL (e.g., https://zoom.us/j/...)";
  }
  return /^https?:\/\//.test(link) ? "" : "Meeting link must start with http:// or https://";
}

export default function EditCourse() {
  const { courseId = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Form | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      if (!user) {
        setError("You must be logged in to edit courses");
        setLoading(false);
        return;
      }
      try {
        const c = await getCourseById(courseId);
        if (!live) return;
        if (c.instructor_id !== user.id) {
          setError("You do not have permission to edit this course");
          return;
        }
        setForm({
          title: c.title || "",
          description: c.description || "",
          category: c.category || "performing-arts",
          ageGroup: c.age_group || "All ages",
          courseType: c.course_type || "group",
          sessionDuration: c.session_duration || "",
          sessionTime: c.session_time || "",
          timezone: c.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
          enrollmentLimit: c.enrollment_limit || "",
          meetingLink: c.meeting_link || "",
          startDate: c.start_date || "",
          repeatEvery: 1,
          repeatUnit: "week",
          selectedDays: c.selected_days || [],
          endDate: c.end_date || "",
          hasEndDate: c.has_end_date || false,
        });
      } catch (err) {
        console.error("Error loading course:", err);
        if (live) setError((err as Error).message || "Failed to load course data");
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [courseId, user]);

  if (loading) {
    return (
      <div className={PAGE}>
        <p role="status" className="sr-only">
          Loading course data...
        </p>
        <div aria-hidden="true" className="flex flex-col gap-6">
          <Skeleton className="h-9 w-48" />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className={i === 1 ? "h-28 w-full" : "h-11 w-full"} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!form) {
    if (!error) return null;
    return (
      <div className={PAGE}>
        <div className={ERROR}>{error}</div>
        <button type="button" onClick={() => navigate(-1)} className={BTN_SECONDARY}>
          Go Back
        </button>
      </div>
    );
  }

  const change = (
    e:
      | ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
      | { target: { name: string; value: string } },
  ) => {
    const t = e.target as HTMLInputElement;
    setForm({ ...form, [t.name]: t.type === "checkbox" ? t.checked : t.value });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return setError("You must be logged in to update a course");
    const linkError = badLink(form.meetingLink);
    if (linkError) return setError(linkError);

    setSaving(true);
    setError("");
    try {
      await updateCourse(
        courseId,
        {
          title: form.title,
          description: form.description,
          category: form.category,
          age_group: form.ageGroup,
          course_type: form.courseType,
          session_duration: form.sessionDuration,
          enrollment_limit: form.enrollmentLimit,
          meeting_link: form.meetingLink,
          timezone: form.timezone,
          start_date: form.startDate,
          session_time: form.sessionTime,
          selected_days: form.selectedDays,
          has_end_date: form.hasEndDate,
          end_date: form.endDate,
        },
        user.id,
      );
      alert("Course updated successfully!");
      navigate(`/courses/${courseId}`);
    } catch (err) {
      console.error("Error updating course:", err);
      setError((err as Error).message || "Failed to update course. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={PAGE}>
      <h1 className="mb-4 text-[1.75rem] font-bold text-(--text-primary)">Edit Course</h1>
      {error && <div className={ERROR}>{error}</div>}

      <form onSubmit={submit} className={AUTH_FORM}>
        <div>
          <div>
            <Group label="Course Title *" htmlFor="title">
              <input
                id="title"
                name="title"
                type="text"
                value={form.title}
                onChange={change}
                required
                placeholder="e.g., Introduction to Positive Parenting"
                className={TEXT}
              />
            </Group>
            <Group label="Description *" htmlFor="description">
              <textarea
                id="description"
                name="description"
                value={form.description}
                onChange={change}
                required
                rows={3}
                placeholder="Describe what students will learn..."
                className={cn(TEXT, "min-h-[200px]")}
              />
            </Group>
            <div>
              <Group label="Category *" htmlFor="category">
                <select
                  id="category"
                  name="category"
                  value={form.category}
                  onChange={change}
                  required
                  className={INPUT}
                >
                  <Options list={CATEGORIES} />
                </select>
              </Group>
              <Group label="Age Group *" htmlFor="ageGroup">
                <select
                  id="ageGroup"
                  name="ageGroup"
                  value={form.ageGroup}
                  onChange={change}
                  required
                  className={INPUT}
                >
                  <Options list={AGE_GROUPS} />
                </select>
              </Group>
            </div>
            <div>
              <Group label="Course Type *" htmlFor="courseType">
                <select
                  id="courseType"
                  name="courseType"
                  value={form.courseType}
                  onChange={change}
                  required
                  className={INPUT}
                >
                  <option value="group">Group Class 👥</option>
                  <option value="one-on-one">One-on-One 👤</option>
                </select>
              </Group>
            </div>
            <div>
              <Group label="Price ($)" htmlFor="price">
                <input
                  id="price"
                  name="price"
                  type="number"
                  value="0.00"
                  disabled
                  placeholder="0.00"
                  className={cn(INPUT, "cursor-not-allowed bg-[#f3f4f6] text-[#6b7280]")}
                />
                <p className={cn(NOTE, "text-[#10b981]")}>✨ Free for all</p>
              </Group>
              <Group label="Max Students" htmlFor="enrollmentLimit">
                <input
                  id="enrollmentLimit"
                  name="enrollmentLimit"
                  type="number"
                  value={form.enrollmentLimit}
                  onChange={change}
                  min="1"
                  placeholder="Unlimited"
                  className={INPUT}
                />
              </Group>
            </div>
          </div>

          <div>
            {form.courseType === "one-on-one" && (
              <div className="mb-4 rounded-lg border-l-4 border-[#3b82f6] bg-[#dbeafe] p-3 text-[0.85rem]">
                <p className="m-0 text-[#1e40af]">
                  ℹ️ Schedule individual sessions with each student after enrollment.
                </p>
              </div>
            )}

            {form.courseType === "group" && (
              <>
                <h3 className="mb-3 text-[1.1rem] font-bold text-[#374151] dark:text-[#e5e7eb]">
                  Schedule
                </h3>
                <div>
                  <Group label="Duration (min) *" htmlFor="sessionDuration">
                    <input
                      id="sessionDuration"
                      name="sessionDuration"
                      type="number"
                      value={form.sessionDuration}
                      onChange={change}
                      required
                      min="15"
                      step="15"
                      placeholder="60"
                      className={INPUT}
                    />
                  </Group>
                  <Group label="Time *" htmlFor="sessionTime">
                    <TimeInput
                      name="sessionTime"
                      value={form.sessionTime}
                      onChange={change}
                      required
                      boxed
                    />
                  </Group>
                  <Group label="Timezone *" htmlFor="timezone">
                    <select
                      id="timezone"
                      name="timezone"
                      value={form.timezone}
                      onChange={change}
                      required
                      className={INPUT}
                    >
                      <Options list={TIMEZONES} />
                    </select>
                    <p className={cn(NOTE, "text-[#666]")}>
                      Students will see times in their local timezone
                    </p>
                  </Group>
                </div>

                <div>
                  <Group label="Start Date *" htmlFor="startDate">
                    <input
                      id="startDate"
                      name="startDate"
                      type="date"
                      value={form.startDate}
                      onChange={change}
                      required
                      className={INPUT}
                    />
                  </Group>
                  {form.hasEndDate && (
                    <Group label="End Date *" htmlFor="endDate">
                      <input
                        id="endDate"
                        name="endDate"
                        type="date"
                        value={form.endDate}
                        onChange={change}
                        min={form.startDate}
                        required
                        className={INPUT}
                      />
                    </Group>
                  )}
                </div>

                <Group label="Repeat Every *" className="mb-4">
                  <div className="flex gap-2">
                    <input
                      type="number"
                      name="repeatEvery"
                      value={form.repeatEvery}
                      onChange={change}
                      min="1"
                      max="52"
                      required
                      className={cn(INPUT, "w-[80px]")}
                    />
                    <select
                      name="repeatUnit"
                      value={form.repeatUnit}
                      onChange={change}
                      required
                      className={cn(INPUT, "flex-1")}
                    >
                      <option value="day">Day(s)</option>
                      <option value="week">Week(s)</option>
                      <option value="month">Month(s)</option>
                    </select>
                  </div>
                </Group>

                {form.repeatUnit === "week" && (
                  <div className={cn(AUTH_GROUP, "mb-4")}>
                    <label className={cn(LABEL, "mb-2")}>On These Days *</label>
                    <DayPicker
                      short
                      selected={form.selectedDays}
                      onToggle={(day) =>
                        setForm({ ...form, selectedDays: toggle(form.selectedDays, day) })
                      }
                    />
                  </div>
                )}

                <div className={AUTH_GROUP}>
                  {/* the old form css stretched this checkbox across the row, so the text wraps */}
                  <label className="mb-2 flex items-center text-[0.9rem] font-medium text-[#374151] dark:text-[#e5e7eb]">
                    <input
                      type="checkbox"
                      name="hasEndDate"
                      checked={form.hasEndDate}
                      onChange={change}
                      className="mr-2 w-full bg-white text-[1rem]"
                    />
                    Set an end date
                  </label>
                </div>
              </>
            )}

            <Group label="Meeting Link (Optional)" htmlFor="meetingLink" className="mt-4">
              <input
                id="meetingLink"
                name="meetingLink"
                type="url"
                value={form.meetingLink}
                onChange={change}
                placeholder="https://zoom.us/j/... or https://meet.google.com/..."
                className={TEXT}
              />
              <p className={cn(NOTE, "text-[#6b7280]")}>
                💡 This link will be used for all sessions. You can add or update it later.
              </p>
            </Group>
          </div>
        </div>

        <FormActions
          onCancel={() => navigate(-1)}
          busy={saving}
          label="Update Course"
          busyLabel="Updating..."
        />
      </form>
    </div>
  );
}
