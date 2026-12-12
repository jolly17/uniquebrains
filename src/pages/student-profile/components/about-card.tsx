import { type Control } from "react-hook-form";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { type ProfileValues } from "@/schema/profile";

import { INTERESTS, NEURODIVERSITY, ROLE_LABEL } from "../constants";
import { CheckboxField } from "./checkbox-field";
import { TextField } from "./text-field";

type Props = { control: Control<ProfileValues>; showOther: boolean };

export function InstructorAboutCard({ control, showOther }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">About you</CardTitle>
        <CardDescription className="text-base">
          Tell families about your teaching experience, approach, and any additional information
          that helps them understand your expertise.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <FormField
          control={control}
          name="bio"
          render={({ field }) => (
            <Textarea
              {...field}
              aria-label="About you"
              rows={6}
              placeholder="e.g., I'm a certified special education teacher with 10 years of experience working with neurodivergent children. I specialize in creating inclusive learning environments and adapting teaching methods to each student's unique needs..."
              className="min-h-40"
            />
          )}
        />
        <CheckboxField
          control={control}
          field="expertise"
          name="expertise"
          legend="Your teaching specializations"
          hint="What neurodiversity areas do you specialize in or have experience teaching?"
          options={NEURODIVERSITY}
        />
        {showOther && (
          <TextField
            control={control}
            name="otherExpertise"
            label="Please specify other expertise"
            placeholder="e.g., Sensory processing disorder"
          />
        )}
      </CardContent>
    </Card>
  );
}

export function StudentAboutCard({ control, showOther }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">About the student/instructor</CardTitle>
        <CardDescription className="text-base">
          Tell us about the student/instructor, their learning goals, and any additional information
          that helps support them better.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <FormField
          control={control}
          name="bio"
          render={({ field }) => (
            <Textarea
              {...field}
              aria-label="About the student/instructor"
              rows={4}
              placeholder="e.g., I love art and music, and I'm excited to learn new things. I learn best with visual aids and hands-on activities..."
              className="min-h-32"
            />
          )}
        />
        <CheckboxField
          control={control}
          field="interests"
          name="interests"
          legend={`${ROLE_LABEL} interests`}
          hint="What topics or activities does the student/instructor enjoy?"
          options={INTERESTS}
        />
        {showOther && (
          <TextField
            control={control}
            name="otherInterest"
            label="Please specify other interest"
            placeholder="e.g., Robotics, photography"
          />
        )}
      </CardContent>
    </Card>
  );
}
