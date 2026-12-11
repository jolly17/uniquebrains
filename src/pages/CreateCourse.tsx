import { useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import BackButton from "@/components/BackButton";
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
import { Input } from "@/components/ui/input";
import { PageContainer, PageDescription, PageHeader, PageTitle } from "@/components/page";
import { useAuth } from "@/context/AuthContext";
import { DURATIONS, FREQUENCIES, TIMEZONES } from "@/lib/courseForm";
import { createCourse } from "@/services/courseService";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="text-xl">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">{children}</CardContent>
    </Card>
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

  const change: Change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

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
        toast.success(result.message);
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
    <PageContainer narrow>
      <BackButton label="Back" />
      <PageHeader>
        <div>
          <PageTitle>Create a course</PageTitle>
          <PageDescription>Set up your course details and schedule.</PageDescription>
        </div>
      </PageHeader>

      {error && <FormError>{error}</FormError>}

      <form onSubmit={submit} className="flex flex-col gap-6">
        <Section title="Course information">
          <CourseBasicsFields form={form} change={change} />
        </Section>

        <Section title="Schedule">
          <div className={FIELD_GRID}>
            <FormField label="Session time *" id="sessionTime">
              <TimeInput name="sessionTime" value={form.sessionTime} onChange={change} required />
            </FormField>
            <SelectField
              name="sessionDuration"
              label="Duration *"
              value={form.sessionDuration}
              options={DURATIONS}
              onChange={change}
              placeholder="Select duration"
              required
            />
            <SelectField
              name="timezone"
              label="Timezone *"
              value={form.timezone}
              options={TIMEZONES}
              onChange={change}
              hint="Students will see times in their local timezone"
              required
            />
          </div>

          <FormField label="Days *" id="days">
            <DayPicker
              selected={form.selectedDays}
              onChange={(selectedDays) => setForm((f) => ({ ...f, selectedDays }))}
            />
          </FormField>

          <RadioField
            name="frequency"
            label="Repeat every *"
            value={form.frequency}
            options={FREQUENCIES}
            onChange={change}
            hint={
              form.frequency === "never"
                ? "One session will be created for each selected day above."
                : 'Choose "Never" for single-session workshops.'
            }
          />

          <div className={FIELD_GRID}>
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
            <FormField
              label="End date (optional)"
              id="endDate"
              hint="Leave empty for an ongoing course."
            >
              <Input
                id="endDate"
                name="endDate"
                type="date"
                value={form.endDate}
                onChange={change}
                min={form.startDate}
                className="h-10"
              />
            </FormField>
          </div>
        </Section>

        <FormActions
          onCancel={() => navigate(-1)}
          busy={loading}
          label="Create course"
          busyLabel="Creating..."
        />
      </form>

      <Dialog open={askProfile} onOpenChange={setAskProfile}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Course created successfully</DialogTitle>
            <DialogDescription>
              Help students learn more about you by completing your instructor profile with your
              teaching specializations.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="max-sm:flex-col-reverse">
            <Button type="button" variant="outline" onClick={() => navigate("/teach/dashboard")}>
              Later
            </Button>
            <Button type="button" onClick={() => navigate("/profile?section=instructor")}>
              Complete profile
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
