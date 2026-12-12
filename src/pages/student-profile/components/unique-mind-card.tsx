import { type Control } from "react-hook-form";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ProfileValues } from "@/schema/profile";

import { NEURODIVERSITY, ROLE_LABEL } from "../constants";
import { CheckboxField } from "./checkbox-field";

export function UniqueMindCard({
  control,
  isInstructor,
}: {
  control: Control<ProfileValues>;
  isInstructor: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{ROLE_LABEL} unique mind</CardTitle>
        <CardDescription className="text-base">
          {isInstructor
            ? "Share what makes your mind unique to help students understand your teaching approach and create a more inclusive learning environment. This information is visible to enrolled students."
            : "Help us understand what makes the student's/instructor's mind unique so we can provide the best support. This information is private and only shared with enrolled course members."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <CheckboxField
          control={control}
          field="neurodiversityProfile"
          name="neurodiversity"
          legend="What's unique about the student's/instructor's mind? (select all that apply)"
          options={NEURODIVERSITY}
        />
      </CardContent>
    </Card>
  );
}
