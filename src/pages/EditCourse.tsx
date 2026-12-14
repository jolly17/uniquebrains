import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";

import { useCourseForEdit, useUpdateCourse } from "@/apis/teaching";
import {
  CourseBasicsFields,
  DaysField,
  FIELD_GRID,
  FormActions,
  FormError,
  RadioField,
  SelectField,
  TextField,
  TimeField,
} from "@/components/CourseForm";
import { PageContainer, PageHeader, PageTitle } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { COURSE_TYPES, TIMEZONES } from "@/lib/courseForm";
import { editCourseSchema, type EditCourseValues } from "@/schema/course";
import type { getCourseById } from "@/services/courseService";

const REPEAT_UNITS: [string, string][] = [
  ["day", "Day(s)"],
  ["week", "Week(s)"],
  ["month", "Month(s)"],
];

type Course = Awaited<ReturnType<typeof getCourseById>>;

const toForm = (c: Course): EditCourseValues => ({
  title: c.title || "",
  description: c.description || "",
  category: c.category || "performing-arts",
  ageGroup: c.age_group || "All ages",
  courseType: c.course_type || "group",
  sessionDuration: c.session_duration || "",
  sessionTime: c.session_time || "",
  timezone: c.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
  enrollmentLimit: c.enrollment_limit || "",
  price: c.price || 0,
  currency: c.currency || "USD",
  paymentInstructions: c.paymentInstructions,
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

// defaults are read once, refetches leave what's being typed alone
function EditForm({ course, userId }: { course: Course; userId: string }) {
  const { id: courseId } = course;
  const navigate = useNavigate();
  const update = useUpdateCourse(courseId);
  const [defaults] = useState(() => toForm(course));
  const form = useForm<EditCourseValues>({
    resolver: zodResolver(editCourseSchema),
    defaultValues: defaults,
  });
  const [courseType, repeatUnit, startDate, hasEndDate] = useWatch({
    control: form.control,
    name: ["courseType", "repeatUnit", "startDate", "hasEndDate"],
  });
  const error =
    update.error && (update.error.message || "Failed to update course. Please try again.");

  const submit = form.handleSubmit((values) => {
    update.reset();
    const updates = {
      title: values.title,
      description: values.description,
      category: values.category,
      age_group: values.ageGroup,
      course_type: values.courseType,
      session_duration: values.sessionDuration,
      enrollment_limit: values.enrollmentLimit,
      price: Number(values.price) || 0,
      currency: values.currency,
      payment_instructions: values.paymentInstructions,
      meeting_link: values.meetingLink,
      timezone: values.timezone,
      start_date: values.startDate,
      session_time: values.sessionTime,
      selected_days: values.selectedDays,
      has_end_date: values.hasEndDate,
      end_date: values.endDate,
    };
    update.mutate({ updates, userId }, { onSuccess: () => navigate(`/courses/${courseId}`) });
  });

  return (
    <PageContainer narrow>
      <PageHeader>
        <PageTitle>Edit course</PageTitle>
      </PageHeader>
      {error && <FormError>{error}</FormError>}

      <Form {...form}>
        <form onSubmit={submit} noValidate className="flex flex-col gap-6">
          <CourseBasicsFields />
          <RadioField name="courseType" label="Course type *" options={COURSE_TYPES} />

          {courseType === "one-on-one" && (
            <p className="rounded-lg border border-border bg-muted p-3 text-sm">
              Schedule individual sessions with each student after enrollment.
            </p>
          )}

          {courseType === "group" && (
            <>
              <h2 className="text-xl font-bold">Schedule</h2>
              <div className={FIELD_GRID}>
                <TextField
                  name="sessionDuration"
                  label="Duration (min) *"
                  type="number"
                  required
                  min="15"
                  step="15"
                  placeholder="60"
                />
                <TimeField name="sessionTime" label="Time *" required />
                <SelectField
                  name="timezone"
                  label="Timezone *"
                  options={TIMEZONES}
                  hint="Students will see times in their local timezone"
                  required
                />
                <TextField name="startDate" label="Start date *" type="date" required />
                {hasEndDate && (
                  <TextField
                    name="endDate"
                    label="End date *"
                    type="date"
                    min={startDate}
                    required
                  />
                )}
              </div>

              <FormField
                control={form.control}
                name="repeatEvery"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Repeat every *</FormLabel>
                    <div className="flex gap-2">
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          min="1"
                          max="52"
                          required
                          className="h-10 w-20 shrink-0"
                        />
                      </FormControl>
                      <SelectField
                        name="repeatUnit"
                        label="Unit"
                        options={REPEAT_UNITS}
                        required
                        className="flex-1 [&>label]:sr-only"
                      />
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {repeatUnit === "week" && (
                <DaysField name="selectedDays" label="On these days *" short />
              )}

              <FormField
                control={form.control}
                name="hasEndDate"
                render={({ field }) => (
                  <FormItem className="flex-row items-center gap-3">
                    <FormControl>
                      <Checkbox
                        ref={field.ref}
                        checked={field.value}
                        onCheckedChange={(v) => field.onChange(v === true)}
                      />
                    </FormControl>
                    <FormLabel className="font-normal">Set an end date</FormLabel>
                  </FormItem>
                )}
              />
            </>
          )}

          <TextField
            name="meetingLink"
            label="Meeting link (optional)"
            hint="This link will be used for all sessions. You can add or update it later."
            type="url"
            placeholder="https://zoom.us/j/... or https://meet.google.com/..."
          />

          <FormActions
            onCancel={() => navigate(-1)}
            busy={update.isPending}
            label="Update course"
            busyLabel="Updating..."
          />
        </form>
      </Form>
    </PageContainer>
  );
}
