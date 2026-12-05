import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { AGE_GROUPS, CATEGORIES, ERROR_NOTE, PANEL, TIMEZONES } from "@/lib/courseForm";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { createCourse } from "@/services/courseService";

const schema = z.object({
  title: z.string().trim().min(1, "Course title is required"),
  description: z.string().trim().min(1, "Description is required"),
  category: z.string().min(1, "Pick a category"),
  ageGroup: z.string().min(1, "Pick an age group"),
  enrollmentLimit: z.string().refine((v) => !v || Number(v) >= 1, "Must be at least 1"),
  sessionDuration: z.string().min(1, "Pick a duration"),
  sessionTime: z.string().min(1, "Session time is required"),
  timezone: z.string().min(1, "Pick a timezone"),
  frequency: z.string().min(1),
  selectedDays: z.array(z.string()),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string(),
});
type Values = z.infer<typeof schema>;

const DURATIONS: [string, string][] = [15, 30, 45, 60].map((m) => [String(m), `${m} minutes`]);
const FREQUENCIES: [string, string][] = [
  ["weekly", "Weekly"],
  ["biweekly", "Bi-weekly (Every 2 weeks)"],
  ["never", "Never (One-time event)"],
];

export default function CreateCourse() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [error, setError] = useState("");
  const [askProfile, setAskProfile] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      category: "performing-arts",
      ageGroup: "All ages",
      enrollmentLimit: "",
      sessionDuration: "",
      sessionTime: "12:00",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      frequency: "weekly",
      selectedDays: [],
      startDate: "",
      endDate: "",
    },
  });
  const { control } = form;
  const frequency = useWatch({ control, name: "frequency" });
  const startDate = useWatch({ control, name: "startDate" });
  const busy = form.formState.isSubmitting;

  const submit = async (values: Values) => {
    if (!user) return setError("You must be logged in to create a course");
    setError("");
    try {
      const result = await createCourse(
        {
          ...values,
          // always group, a limit of 1 makes it one-on-one
          courseType: "group",
          // every instructor gets one standing jitsi room
          meetingLink: `https://meet.jit.si/UB-${user.id.split("-")[0]}`,
          endDate: values.endDate || null,
        },
        user,
      );
      if (!profile?.expertise?.length) {
        setAskProfile(true);
      } else {
        toast.success(result.message);
        navigate("/teach/dashboard");
      }
    } catch (err) {
      console.error("Error creating course:", err);
      setError((err as Error).message || "Failed to create course. Please try again.");
    }
  };

  return (
    <div>
      <BackButton label="Back" />
      <h1 className="mb-2">Create New Course</h1>
      <p className="mb-8 text-(--muted-ink)">Set up your course details and schedule</p>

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
                rows={4}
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
                <TextField
                  control={control}
                  name="enrollmentLimit"
                  label="Max Students"
                  type="number"
                  min={1}
                  placeholder="Unlimited"
                  hint="Set to 1 for one-on-one classes"
                />
                <div className="flex flex-col gap-2">
                  <Label htmlFor="price">Price ($)</Label>
                  <Input id="price" type="number" value="0.00" disabled readOnly />
                  <p className="text-[0.9375rem] text-(--color-success)">Free for all</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className={PANEL}>
            <CardHeader>
              <CardTitle className="text-xl">Schedule</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
                <TimeField control={control} name="sessionTime" label="Session Time *" />
                <SelectField
                  control={control}
                  name="sessionDuration"
                  label="Duration (minutes) *"
                  options={DURATIONS}
                  placeholder="Select duration"
                />
                <SelectField
                  control={control}
                  name="timezone"
                  label="Timezone *"
                  options={TIMEZONES}
                  hint="Students will see times in their local timezone"
                />
                <SelectField
                  control={control}
                  name="frequency"
                  label="Repeat Every *"
                  options={FREQUENCIES}
                  hint={
                    frequency === "never"
                      ? "One session will be created for each selected day above"
                      : 'Choose "Never" for single-session workshops'
                  }
                />
              </div>
              <DaysField control={control} name="selectedDays" label="Days *" />
              <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
                <DateField control={control} name="startDate" label="Start Date *" />
                <DateField
                  control={control}
                  name="endDate"
                  label="End Date (Optional)"
                  min={startDate || undefined}
                  hint="Leave empty for ongoing course"
                />
              </div>
            </CardContent>
          </Card>

          <FormActions
            onCancel={() => navigate(-1)}
            busy={busy}
            label="Create Course"
            busyLabel="Creating..."
          />
        </form>
      </Form>

      <Dialog open={askProfile} onOpenChange={setAskProfile}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Course Created Successfully!</DialogTitle>
            <DialogDescription>
              Help students learn more about you by completing your instructor profile with your
              teaching specializations.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              className={BTN_LIP.outline}
              onClick={() => navigate("/teach/dashboard")}
            >
              Later
            </Button>
            <Button
              className={BTN_LIP.default}
              onClick={() => navigate("/profile?section=instructor")}
            >
              Complete Profile
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
