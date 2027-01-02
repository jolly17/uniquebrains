import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";

import { useSaveCourseDetails } from "@/apis/teaching";
import { FormField } from "@/components/common/FormField";
import {
  DaysField,
  FIELD_GRID,
  PriceFields,
  SelectField,
  TextAreaField,
  TextField,
  TimeField,
} from "@/components/CourseForm";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useAuth } from "@/context/AuthContext";
import { AGE_GROUPS, CATEGORIES, DURATIONS, FREQUENCIES, TIMEZONES } from "@/lib/courseForm";
import { Card } from "@/components/ui/card";
import { formatPrice } from "@/lib/pricing";
import { HEADING } from "@/lib/styles";
import { cn } from "cn";
import { courseDetailsSchema, type CourseDetailsValues } from "@/schema/course";
import { parseDay } from "@/utils/timezoneUtils";
import type { Course } from "../types";
import { toDraft } from "../utils";

const Value = ({ children }: { children: ReactNode }) => (
  <p className="text-base break-words text-muted-foreground">{children}</p>
);

export function DetailsTab({ course }: { course: Course }) {
  const { user } = useAuth();
  const update = useSaveCourseDetails(course.id);
  const [editing, setEditing] = useState(false);
  const form = useForm<CourseDetailsValues>({
    resolver: zodResolver(courseDetailsSchema),
    defaultValues: toDraft(course),
  });
  const frequency = useWatch({ control: form.control, name: "frequency" });

  // seeded on each edit, refetches leave what's being typed alone
  const edit = () => {
    form.reset(toDraft(course));
    setEditing(true);
  };

  const save = form.handleSubmit((draft) => {
    if (!user) return;
    const scheduleChanged =
      draft.sessionTime !== course.session_time ||
      draft.sessionDuration !== course.session_duration ||
      JSON.stringify(draft.selectedDays) !== JSON.stringify(course.selected_days) ||
      draft.endDate !== course.end_date ||
      draft.timezone !== course.timezone ||
      draft.frequency !== course.frequency;

    const updates = {
      title: draft.title,
      description: draft.description,
      category: draft.category,
      age_group: draft.ageGroup,
      session_duration: draft.sessionDuration || null,
      session_time: draft.sessionTime || null,
      selected_days: draft.selectedDays,
      timezone: draft.timezone,
      meeting_link: draft.meetingLink,
      frequency: draft.frequency,
      enrollment_limit: draft.enrollmentLimit || null,
      price: Number(draft.price) || 0,
      currency: draft.currency,
      payment_instructions: draft.paymentInstructions,
      end_date: draft.endDate || null,
      has_end_date: !!draft.endDate,
    };
    update.mutate(
      { updates, userId: user.id, scheduleChanged },
      { onSuccess: () => setEditing(false) },
    );
  });

  const frequencyLabel = FREQUENCIES.find(([v]) => v === (course.frequency || "weekly"))?.[1];

  // one row: the form field while editing, the saved value otherwise
  const row = (
    name: keyof CourseDetailsValues,
    label: string,
    options: [string, string][] | null,
    shown: ReactNode,
    hint?: ReactNode,
  ) =>
    editing && options ? (
      <SelectField name={name} label={label} options={options} placeholder="Select" hint={hint} />
    ) : (
      <FormField label={label} id={name}>
        <Value>{shown}</Value>
      </FormField>
    );

  // same idea for everything that isn't a select
  const field = (name: string, label: string, input: ReactNode, shown: ReactNode) =>
    editing ? (
      input
    ) : (
      <FormField label={label} id={name}>
        <Value>{shown}</Value>
      </FormField>
    );

  return (
    <Card variant="panel" className="p-4 sm:p-6 md:p-8">
      <div className="mb-8 flex flex-col gap-4 border-b-2 border-edge pb-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className={cn(HEADING, "text-2xl")}>Course information</h2>
        {editing ? (
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={save}
              isLoading={update.isPending}
              className="flex-1 sm:flex-none"
            >
              Save changes
            </Button>
            <Button
              type="button"
              onClick={() => setEditing(false)}
              variant="outline"
              className="flex-1 sm:flex-none"
            >
              Cancel
            </Button>
          </div>
        ) : (
          <Button type="button" onClick={edit}>
            Edit details
          </Button>
        )}
      </div>

      <Form {...form}>
        <div className="flex flex-col gap-6">
          {field(
            "title",
            "Course title",
            <TextField name="title" label="Course title" />,
            course.title,
          )}
          {field(
            "description",
            "Description",
            <TextAreaField name="description" label="Description" />,
            course.description,
          )}

          <div className={cn(FIELD_GRID, "lg:grid-cols-3")}>
            {row("category", "Category", CATEGORIES, course.category)}
            {row("ageGroup", "Age group", AGE_GROUPS, course.age_group)}
            {field(
              "enrollmentLimit",
              "Max students",
              <TextField
                name="enrollmentLimit"
                label="Max students"
                type="number"
                min="1"
                placeholder="Unlimited"
              />,
              course.enrollment_limit || "Unlimited",
            )}
          </div>

          {editing ? (
            <PriceFields />
          ) : (
            <>
              <FormField label="Price" id="price">
                <Value>{formatPrice(course.price, course.currency)}</Value>
              </FormField>
              {!!course.price && (
                <FormField label="How to pay" id="paymentInstructions">
                  <Value>
                    <span className="whitespace-pre-wrap">
                      {course.paymentInstructions || "Not set"}
                    </span>
                  </Value>
                </FormField>
              )}
            </>
          )}

          <h3 className="mt-4 text-xl font-bold">Schedule</h3>

          <div className={cn(FIELD_GRID, "lg:grid-cols-3")}>
            {field(
              "sessionTime",
              "Session time",
              <TimeField name="sessionTime" label="Session time" />,
              course.session_time || "Not set",
            )}
            {row(
              "sessionDuration",
              "Duration",
              DURATIONS,
              course.session_duration ? `${course.session_duration} minutes` : "Not set",
            )}
            {row("timezone", "Timezone", TIMEZONES, course.timezone || "Not set")}
          </div>

          {field(
            "selectedDays",
            "Days",
            <DaysField name="selectedDays" label="Days" />,
            course.selected_days?.join(", ") || "Not set",
          )}

          {row(
            "frequency",
            "Repeat every",
            FREQUENCIES,
            frequencyLabel,
            frequency === "never"
              ? "One session will be created for each selected day above"
              : 'Choose "Never" for single-session workshops',
          )}

          {field(
            "endDate",
            "End date (optional)",
            <TextField
              name="endDate"
              label="End date (optional)"
              hint="Leave empty for an ongoing course"
              type="date"
            />,
            course.end_date ? parseDay(course.end_date).toLocaleDateString("en-US") : "Ongoing",
          )}

          {field(
            "meetingLink",
            "Meeting link",
            <TextField
              name="meetingLink"
              label="Meeting link"
              type="url"
              placeholder="https://zoom.us/j/... or https://meet.google.com/..."
            />,
            course.meeting_link || "Not set",
          )}
        </div>
      </Form>
    </Card>
  );
}
