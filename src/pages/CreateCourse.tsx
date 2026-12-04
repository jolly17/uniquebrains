import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";

import BackButton from "@/components/BackButton";
import { DayPicker, FormActions, Options } from "@/components/CourseForm";
import TimeInput from "@/components/TimeInput";
import { useAuth } from "@/context/AuthContext";
import { AGE_GROUPS, CATEGORIES, TIMEZONES, toggle } from "@/lib/courseForm";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { createCourse } from "@/services/courseService";

const INPUT =
  "w-full rounded-md border border-[#e5e7eb] bg-white p-3 text-[1rem] font-[inherit] focus:border-[#3b82f6] focus:shadow-[0_0_0_3px_rgba(59,130,246,0.1)] focus:outline-none";
const ROW = "grid grid-cols-[1fr_1fr] gap-4 max-md:grid-cols-1";
const HINT = "mt-2 text-[0.875rem] text-(--text-secondary)";

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5">
      <label
        htmlFor={htmlFor}
        className="text-[0.9rem] font-semibold text-[#374151] dark:text-[#e5e7eb]"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg bg-white p-8 shadow-[0_1px_3px_rgba(0,0,0,0.1)] max-md:p-6 dark:bg-[#1f2937]">
      <h2 className="m-0 mb-6 border-b-2 border-[#e5e7eb] pb-4 text-[1.5rem] font-bold text-[#111827] dark:border-[#374151] dark:text-[#f9fafb]">
        {title}
      </h2>
      <div className="flex flex-col gap-6">{children}</div>
    </div>
  );
}

export default function CreateCourse() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [askProfile, setAskProfile] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "performing-arts",
    ageGroup: "All ages",
    // always group, a limit of 1 makes it one-on-one
    courseType: "group",
    sessionDuration: "",
    sessionTime: "12:00",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    enrollmentLimit: "",
    startDate: "",
    frequency: "weekly",
    selectedDays: [] as string[],
    endDate: "",
  });

  const change = (
    e:
      | ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
      | { target: { name: string; value: string } },
  ) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return setError("You must be logged in to create a course");
    if (!form.sessionTime) return setError("Session time is required");

    setLoading(true);
    setError("");
    try {
      const result = await createCourse(
        {
          ...form,
          // every instructor gets one standing jitsi room
          meetingLink: `https://meet.jit.si/UB-${user.id.split("-")[0]}`,
          endDate: form.endDate || null,
        },
        user,
      );
      if (!profile?.expertise?.length) {
        setAskProfile(true);
      } else {
        alert(result.message);
        navigate("/teach/dashboard");
      }
    } catch (err) {
      console.error("Error creating course:", err);
      setError((err as Error).message || "Failed to create course. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] p-8 max-md:p-4">
      <div className="mb-8">
        <BackButton label="Back" />
        <h1 className="mb-2 text-[2rem] font-bold text-(--text-primary)">Create New Course</h1>
        <p className="text-(--text-secondary)">Set up your course details and schedule</p>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-[#fecaca] bg-[#fee2e2] p-4 text-[#dc2626]">
          {error}
        </div>
      )}

      <form onSubmit={submit} className="flex flex-col gap-6">
        <Card title="Course Information">
          <Field label="Course Title *" htmlFor="title">
            <input
              id="title"
              name="title"
              type="text"
              value={form.title}
              onChange={change}
              required
              placeholder="e.g., Introduction to Positive Parenting"
              className={INPUT}
            />
          </Field>
          <Field label="Description *" htmlFor="description">
            <textarea
              id="description"
              name="description"
              value={form.description}
              onChange={change}
              required
              rows={4}
              placeholder="Describe what students will learn..."
              className={cn(INPUT, "min-h-[100px] resize-y")}
            />
          </Field>
          <div className={ROW}>
            <Field label="Category *" htmlFor="category">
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
            </Field>
            <Field label="Age Group *" htmlFor="ageGroup">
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
            </Field>
            <Field label="Max Students" htmlFor="enrollmentLimit">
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
              <p className={HINT}>💡 Set to 1 for one-on-one classes</p>
            </Field>
            <Field label="Price ($)" htmlFor="price">
              <input
                id="price"
                name="price"
                type="number"
                value="0.00"
                disabled
                placeholder="0.00"
                className={cn(INPUT, "cursor-not-allowed bg-[#f3f4f6] text-[#6b7280]")}
              />
              <p className={cn(HINT, "text-[#10b981]")}>✨ Free for all</p>
            </Field>
          </div>
        </Card>

        <Card title="Schedule">
          <div className={ROW}>
            <Field label="Session Time *" htmlFor="sessionTime">
              <TimeInput name="sessionTime" value={form.sessionTime} onChange={change} required />
            </Field>
            <Field label="Duration (minutes) *" htmlFor="sessionDuration">
              <select
                id="sessionDuration"
                name="sessionDuration"
                value={form.sessionDuration}
                onChange={change}
                required
                className={INPUT}
              >
                <option value="">Select duration</option>
                {[15, 30, 45, 60].map((m) => (
                  <option key={m} value={m}>
                    {`${m} minutes`}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Timezone *" htmlFor="timezone">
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
              <p className={HINT}>Students will see times in their local timezone</p>
            </Field>
          </div>

          <Field label="Days *">
            <DayPicker
              selected={form.selectedDays}
              onToggle={(day) =>
                setForm((f) => ({ ...f, selectedDays: toggle(f.selectedDays, day) }))
              }
            />
          </Field>

          <Field label="Repeat Every *" htmlFor="frequency">
            <select
              id="frequency"
              name="frequency"
              value={form.frequency}
              onChange={change}
              required
              className={INPUT}
            >
              <option value="weekly">Weekly</option>
              <option value="biweekly">Bi-weekly (Every 2 weeks)</option>
              <option value="never">Never (One-time event)</option>
            </select>
            <p className={HINT}>
              {form.frequency === "never"
                ? "💡 One session will be created for each selected day above"
                : '💡 Choose "Never" for single-session workshops'}
            </p>
          </Field>

          <div className={ROW}>
            <Field label="Start Date *" htmlFor="startDate">
              <input
                id="startDate"
                name="startDate"
                type="date"
                value={form.startDate}
                onChange={change}
                required
                className={INPUT}
              />
            </Field>
            <Field label="End Date (Optional)" htmlFor="endDate">
              <input
                id="endDate"
                name="endDate"
                type="date"
                value={form.endDate}
                onChange={change}
                min={form.startDate}
                className={INPUT}
              />
              <p className={HINT}>💡 Leave empty for ongoing course</p>
            </Field>
          </div>
        </Card>

        <FormActions
          onCancel={() => navigate(-1)}
          busy={loading}
          label="Create Course"
          busyLabel="Creating..."
        />
      </form>

      {askProfile && (
        <div
          onClick={() => setAskProfile(false)}
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-[500px] overflow-y-auto rounded-xl bg-white p-8 dark:bg-[#1f2937]"
          >
            <h2 className="mb-6 text-[1.5rem] text-(--text-primary)">
              🎉 Course Created Successfully!
            </h2>
            <p className="mt-4 mb-6">
              Help students learn more about you by completing your instructor profile with your
              teaching specializations.
            </p>
            <div className="flex justify-end gap-4">
              <button
                type="button"
                onClick={() => navigate("/teach/dashboard")}
                className={BTN_SECONDARY}
              >
                Later
              </button>
              <button
                type="button"
                onClick={() => navigate("/profile?section=instructor")}
                className={BTN_PRIMARY}
              >
                Complete Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
