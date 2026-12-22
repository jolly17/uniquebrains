import { type Control } from "react-hook-form";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ProfileValues } from "@/schema/profile";

import { ROLE_LABEL } from "../constants";
import { TextField } from "./text-field";

export function PersonalInfoCard({
  control,
  isInstructor,
}: {
  control: Control<ProfileValues>;
  isInstructor: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Personal information</CardTitle>
        <CardDescription>
          <strong>Private.</strong> Used for your courses and emails. Never shown to other members.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {(["firstName", "lastName"] as const).map((key) => (
            <TextField
              key={key}
              control={control}
              name={key}
              label={`${ROLE_LABEL} ${key === "firstName" ? "first" : "last"} name`}
              autoComplete={key === "firstName" ? "given-name" : "family-name"}
              required
            />
          ))}
        </div>
        <TextField
          control={control}
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          required
        />
        {!isInstructor && (
          <TextField
            control={control}
            name="age"
            label={`${ROLE_LABEL} age`}
            type="number"
            min="3"
            max="100"
            placeholder="Enter age"
            className="sm:max-w-40"
          />
        )}
      </CardContent>
    </Card>
  );
}
