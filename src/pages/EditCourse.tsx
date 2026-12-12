import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { useCourseForEdit, useUpdateCourse } from "@/apis/teaching";
import { FormField } from "@/components/common/FormField";
import {
  CourseBasicsFields,
  FIELD_GRID,
  FormError,
  DayPicker,
  FormActions,
  RadioField,
  SelectField,
  type Change,
} from "@/components/CourseForm";
import TimeInput from "@/components/TimeInput";
import { PageContainer, PageHeader, PageTitle } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { COURSE_TYPES, TIMEZONES } from "@/lib/courseForm";
import type { getCourseById } from "@/services/courseService";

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

const REPEAT_UNITS: [string, string][] = [
  ["day", "Day(s)"],
  ["week", "Week(s)"],
  ["month", "Month(s)"],
];

function badLink(link: string) {
  if (!link.trim()) return "";
  try {
    new URL(link);
  } catch {
    return "Please enter a valid meeting link URL (e.g., https://zoom.us/j/...)";
  }
  return /^https?:\/\//.test(link) ? "" : "Meeting link must start with http:// or https://";
}

type Course = Awaited<ReturnType<typeof getCourseById>>;

const toForm = (c: Course): Form => ({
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

export default function EditCourse() {
  const { courseId = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: course, isPending, error: loadError } = useCourseForEdit(courseId, !!user);

  if (user && isPending) {
    return (
      <PageContainer narrow>
        <p role="status" className="sr-only">
          Loading course data...
        </p>
        <div aria-hidden="true" className="flex flex-col gap-6">
          <Skeleton className="h-9 w-48" />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className={i === 1 ? "h-28 w-full" : "h-10 w-full"} />
            </div>
          ))}
        </div>
      </PageContainer>
    );
  }

  let error = "";
  if (!user) error = "You must be logged in to edit courses";
  else if (!course) error = loadError?.message || "Failed to load course data";
  else if (course.instructor_id !== user.id) {
    error = "You do not have permission to edit this course";
  }

  if (error || !course || !user) {
    return (
      <PageContainer narrow>
        <FormError>{error}</FormError>
        <Button type="button" onClick={() => navigate(-1)} variant="outline">
          Go back
        </Button>
      </PageContainer>
    );
  }

  return <EditForm course={course} userId={user.id} />;
}

// state is seeded once, refetches leave what's being typed alone
function EditForm({ course, userId }: { course: Course; userId: string }) {
  const { id: courseId } = course;
  const navigate = useNavigate();
  const update = useUpdateCourse(courseId);
  const [form, setForm] = useState(() => toForm(course));
  const [invalid, setInvalid] = useState("");
  const error =
    invalid ||
    (update.error && (update.error.message || "Failed to update course. Please try again."));

  const change: Change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    update.reset();
    const linkError = badLink(form.meetingLink);
    setInvalid(linkError);
    if (linkError) return;

    const updates = {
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
    };
    update.mutate({ updates, userId }, { onSuccess: () => navigate(`/courses/${courseId}`) });
  };

  return (
    <PageContainer narrow>
      <PageHeader>
        <PageTitle>Edit course</PageTitle>
      </PageHeader>
      {error && <FormError>{error}</FormError>}

      <form onSubmit={submit} className="flex flex-col gap-6">
        <CourseBasicsFields form={form} change={change} />
        <RadioField
          name="courseType"
          label="Course type *"
          value={form.courseType}
          options={COURSE_TYPES}
          onChange={change}
        />

        {form.courseType === "one-on-one" && (
          <p className="rounded-lg border border-border bg-muted p-3 text-sm">
            Schedule individual sessions with each student after enrollment.
          </p>
        )}

        {form.courseType === "group" && (
          <>
            <h2 className="text-xl font-bold">Schedule</h2>
            <div className={FIELD_GRID}>
              <FormField label="Duration (min) *" id="sessionDuration">
                <Input
                  id="sessionDuration"
                  name="sessionDuration"
                  type="number"
                  value={form.sessionDuration}
                  onChange={change}
                  required
                  min="15"
                  step="15"
                  placeholder="60"
                  className="h-10"
                />
              </FormField>
              <FormField label="Time *" id="sessionTime">
                <TimeInput name="sessionTime" value={form.sessionTime} onChange={change} required />
              </FormField>
              <SelectField
                name="timezone"
                label="Timezone *"
                value={form.timezone}
                options={TIMEZONES}
                onChange={change}
                hint="Students will see times in their local timezone"
                required
              />
              <FormField label="Start date *" id="startDate">
                <Input
                  id="startDate"
                  name="startDate"
                  type="date"
                  value={form.startDate}
                  onChange={change}
                  required
                  className="h-10"
                />
              </FormField>
              {form.hasEndDate && (
                <FormField label="End date *" id="endDate">
                  <Input
                    id="endDate"
                    name="endDate"
                    type="date"
                    value={form.endDate}
                    onChange={change}
                    min={form.startDate}
                    required
                    className="h-10"
                  />
                </FormField>
              )}
            </div>

            <FormField label="Repeat every *" id="repeatEvery">
              <div className="flex gap-2">
                <Input
                  id="repeatEvery"
                  type="number"
                  name="repeatEvery"
                  value={form.repeatEvery}
                  onChange={change}
                  min="1"
                  max="52"
                  required
                  className="h-10 w-20 shrink-0"
                />
                <SelectField
                  name="repeatUnit"
                  label="Unit"
                  value={form.repeatUnit}
                  options={REPEAT_UNITS}
                  onChange={change}
                  required
                  className="flex-1 [&>label]:sr-only"
                />
              </div>
            </FormField>

            {form.repeatUnit === "week" && (
              <FormField label="On these days *" id="days">
                <DayPicker
                  short
                  selected={form.selectedDays}
                  onChange={(selectedDays) => setForm({ ...form, selectedDays })}
                />
              </FormField>
            )}

            <div className="flex items-center gap-3">
              <Checkbox
                id="hasEndDate"
                checked={form.hasEndDate}
                onCheckedChange={(v) => setForm({ ...form, hasEndDate: v === true })}
              />
              <Label htmlFor="hasEndDate" className="font-normal">
                Set an end date
              </Label>
            </div>
          </>
        )}

        <FormField
          label="Meeting link (optional)"
          id="meetingLink"
          hint="This link will be used for all sessions. You can add or update it later."
        >
          <Input
            id="meetingLink"
            name="meetingLink"
            type="url"
            value={form.meetingLink}
            onChange={change}
            placeholder="https://zoom.us/j/... or https://meet.google.com/..."
            className="h-10"
          />
        </FormField>

        <FormActions
          onCancel={() => navigate(-1)}
          busy={update.isPending}
          label="Update course"
          busyLabel="Updating..."
        />
      </form>
    </PageContainer>
  );
}
