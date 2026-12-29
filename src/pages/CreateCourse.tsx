import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useCreateCourse } from "@/apis/teaching";
import BackButton from "@/components/BackButton";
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
import { PageContainer, PageDescription, PageHeader, PageTitle } from "@/components/page";
import { useAuth } from "@/context/AuthContext";
import { DURATIONS, FREQUENCIES, TIMEZONES } from "@/lib/courseForm";
import { createCourseSchema, type CreateCourseValues } from "@/schema/course";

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
  const create = useCreateCourse();
  const [invalid, setInvalid] = useState("");
  const [askProfile, setAskProfile] = useState(false);
  const form = useForm<CreateCourseValues>({
    resolver: zodResolver(createCourseSchema),
    defaultValues: {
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
      price: "",
      currency: "USD",
      paymentInstructions: "",
      startDate: "",
      frequency: "weekly",
      selectedDays: [],
      endDate: "",
    },
  });
  const [startDate, frequency] = useWatch({
    control: form.control,
    name: ["startDate", "frequency"],
  });

  const error =
    invalid ||
    (create.error && (create.error.message || "Failed to create course. Please try again."));

  const submit = form.handleSubmit((values) => {
    create.reset();
    if (!user) return setInvalid("You must be logged in to create a course");
    setInvalid("");

    const input = {
      ...values,
      // random room so nobody can guess it
      meetingLink: `https://meet.jit.si/UB-${crypto.randomUUID()}`,
      endDate: values.endDate || null,
      hasEndDate: !!values.endDate,
    };
    create.mutate(
      { input, user },
      {
        onSuccess: (result) => {
          if (!profile?.expertise?.length) return setAskProfile(true);
          toast.success(result.message);
          navigate("/teach/dashboard");
        },
      },
    );
  });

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

      <Form {...form}>
        <form onSubmit={submit} noValidate className="flex flex-col gap-6">
          <Section title="Course information">
            <CourseBasicsFields />
          </Section>

          <Section title="Schedule">
            <div className={FIELD_GRID}>
              <TimeField name="sessionTime" label="Session time *" required />
              <SelectField
                name="sessionDuration"
                label="Duration *"
                options={DURATIONS}
                placeholder="Select duration"
                required
              />
              <SelectField
                name="timezone"
                label="Timezone *"
                options={TIMEZONES}
                hint="Students will see times in their local timezone"
                required
              />
            </div>

            <DaysField name="selectedDays" label="Days *" />

            <RadioField
              name="frequency"
              label="Repeat every *"
              options={FREQUENCIES}
              hint={
                frequency === "never"
                  ? "One session will be created for each selected day above."
                  : 'Choose "Never" for single-session workshops.'
              }
            />

            <div className={FIELD_GRID}>
              <TextField name="startDate" label="Start date *" type="date" required />
              <TextField
                name="endDate"
                label="End date (optional)"
                hint="Leave empty for an ongoing course."
                type="date"
                min={startDate}
              />
            </div>
          </Section>

          <FormActions
            onCancel={() => navigate(-1)}
            busy={create.isPending}
            label="Create course"
            busyLabel="Creating..."
          />
        </form>
      </Form>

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
            <Button type="button" onClick={() => navigate("/profile")}>
              Complete profile
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
