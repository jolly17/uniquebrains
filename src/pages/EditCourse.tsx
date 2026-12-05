import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import BackButton from "@/components/BackButton";
import {
  DateField,
  DaysField,
  FormActions,
  SelectField,
  TextField,
  TimeField,
} from "@/components/CourseForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { AGE_GROUPS, CATEGORIES, ERROR_NOTE, INFO_NOTE, PANEL, TIMEZONES } from "@/lib/courseForm";
import { BTN_LIP, PRESS } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { getCourseById, updateCourse } from "@/services/courseService";

function badLink(link: string) {
  if (!link.trim()) return "";
  try {
    new URL(link);
  } catch {
    return "Please enter a valid meeting link URL (e.g., https://zoom.us/j/...)";
  }
  return /^https?:\/\//.test(link) ? "" : "Meeting link must start with http:// or https://";
}

const schema = z
  .object({
    title: z.string().trim().min(1, "Course title is required"),
    description: z.string().trim().min(1, "Description is required"),
    category: z.string().min(1),
    ageGroup: z.string().min(1),
    courseType: z.string().min(1),
    sessionDuration: z.string(),
    sessionTime: z.string(),
    timezone: z.string(),
    enrollmentLimit: z.string().refine((v) => !v || Number(v) >= 1, "Must be at least 1"),
    meetingLink: z.string().refine((v) => !badLink(v), { error: (i) => badLink(String(i.input)) }),
    startDate: z.string(),
    selectedDays: z.array(z.string()),
    endDate: z.string(),
    hasEndDate: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.courseType !== "group") return;
    const need = (key: "sessionDuration" | "sessionTime" | "startDate", msg: string) => {
      if (!v[key]) ctx.addIssue({ code: "custom", path: [key], message: msg });
    };
    need("sessionDuration", "Duration is required");
    need("sessionTime", "Time is required");
    need("startDate", "Start date is required");
    if (v.hasEndDate && !v.endDate)
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "End date is required" });
  });
type Values = z.infer<typeof schema>;

const TYPES: [string, string][] = [
  ["group", "Group Class"],
  ["one-on-one", "One-on-One"],
];

export default function EditCourse() {
  const { courseId = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      category: "performing-arts",
      ageGroup: "All ages",
      courseType: "group",
      sessionDuration: "",
      sessionTime: "",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      enrollmentLimit: "",
      meetingLink: "",
      startDate: "",
      selectedDays: [],
      endDate: "",
      hasEndDate: false,
    },
  });
  const { control } = form;
  const courseType = useWatch({ control, name: "courseType" });
  const hasEndDate = useWatch({ control, name: "hasEndDate" });
  const startDate = useWatch({ control, name: "startDate" });
  const loaded = !loading && !error;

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
        form.reset({
          title: c.title || "",
          description: c.description || "",
          category: c.category || "performing-arts",
          ageGroup: c.age_group || "All ages",
          courseType: c.course_type || "group",
          sessionDuration: String(c.session_duration || ""),
          sessionTime: c.session_time || "",
          timezone: c.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
          enrollmentLimit: String(c.enrollment_limit || ""),
          meetingLink: c.meeting_link || "",
          startDate: c.start_date || "",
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
  }, [courseId, user, form]);

  const submit = async (v: Values) => {
    if (!user) return setError("You must be logged in to update a course");
    setError("");
    try {
      await updateCourse(
        courseId,
        {
          title: v.title,
          description: v.description,
          category: v.category,
          age_group: v.ageGroup,
          course_type: v.courseType,
          session_duration: v.sessionDuration,
          enrollment_limit: v.enrollmentLimit,
          meeting_link: v.meetingLink,
          timezone: v.timezone,
          start_date: v.startDate,
          session_time: v.sessionTime,
          selected_days: v.selectedDays,
          has_end_date: v.hasEndDate,
          end_date: v.endDate,
        },
        user.id,
      );
      toast.success("Course updated successfully!");
      navigate(`/courses/${courseId}`);
    } catch (err) {
      console.error("Error updating course:", err);
      setError((err as Error).message || "Failed to update course. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <p className="sr-only" role="status">
          Loading course data...
        </p>
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!loaded) {
    return (
      <div className="flex flex-col items-start gap-6">
        <p role="alert" className={ERROR_NOTE}>
          {error}
        </p>
        <Button variant="outline" className={BTN_LIP.outline} onClick={() => navigate(-1)}>
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div>
      <BackButton label="Back" />
      <h1 className="mb-8">Edit Course</h1>
      {error && (
        <p role="alert" className={cn("mb-6", ERROR_NOTE)}>
          {error}
        </p>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-6">
          <Card className={PANEL}>
            <CardHeader>
              <CardTitle className="text-xl">Course Information</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <TextField
                control={control}
                name="title"
                label="Course Title *"
                placeholder="e.g., Introduction to Positive Parenting"
              />
              <TextField
                control={control}
                name="description"
                label="Description *"
                multiline
                rows={5}
                placeholder="Describe what students will learn..."
              />
              <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
                <SelectField
                  control={control}
                  name="category"
                  label="Category *"
                  options={CATEGORIES}
                />
                <SelectField
                  control={control}
                  name="ageGroup"
                  label="Age Group *"
                  options={AGE_GROUPS}
                />
                <SelectField
                  control={control}
                  name="courseType"
                  label="Course Type *"
                  options={TYPES}
                />
                <TextField
                  control={control}
                  name="enrollmentLimit"
                  label="Max Students"
                  type="number"
                  min={1}
                  placeholder="Unlimited"
                />
                <div className="flex flex-col gap-2">
                  <Label htmlFor="price">Price ($)</Label>
                  <Input id="price" type="number" value="0.00" disabled readOnly />
                  <p className="text-[0.9375rem] text-(--color-success)">Free for all</p>
                </div>
              </div>
              <TextField
                control={control}
                name="meetingLink"
                label="Meeting Link (Optional)"
                type="url"
                placeholder="https://zoom.us/j/... or https://meet.google.com/..."
                hint="This link will be used for all sessions. You can add or update it later."
              />
            </CardContent>
          </Card>

          {courseType === "one-on-one" && (
            <p className={INFO_NOTE}>
              Schedule individual sessions with each student after enrollment.
            </p>
          )}

          {courseType === "group" && (
            <Card className={PANEL}>
              <CardHeader>
                <CardTitle className="text-xl">Schedule</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-6">
                <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
                  <TextField
                    control={control}
                    name="sessionDuration"
                    label="Duration (min) *"
                    type="number"
                    min={15}
                    placeholder="60"
                  />
                  <TimeField control={control} name="sessionTime" label="Time *" />
                  <SelectField
                    control={control}
                    name="timezone"
                    label="Timezone *"
                    options={TIMEZONES}
                    hint="Students will see times in their local timezone"
                  />
                  <DateField control={control} name="startDate" label="Start Date *" />
                </div>
                <DaysField control={control} name="selectedDays" label="On These Days *" />
                <FormField
                  control={control}
                  name="hasEndDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel
                        data-state={field.value ? "on" : "off"}
                        className={cn(PRESS, "flex w-fit items-center gap-3 px-4 py-3 font-bold")}
                      >
                        <FormControl>
                          <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                        Set an end date
                      </FormLabel>
                    </FormItem>
                  )}
                />
                {hasEndDate && (
                  <div className="max-w-sm">
                    <DateField
                      control={control}
                      name="endDate"
                      label="End Date *"
                      min={startDate || undefined}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <FormActions
            onCancel={() => navigate(-1)}
            busy={form.formState.isSubmitting}
            label="Update Course"
            busyLabel="Updating..."
          />
        </form>
      </Form>
    </div>
  );
}
