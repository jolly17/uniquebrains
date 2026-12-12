import { z } from "zod";

import { numberError } from "@/schema/course";

const REQUIRED = "Please fill out this field.";

export const studentSchema = z.object({
  firstName: z.string().min(1, REQUIRED),
  age: z.string().superRefine((v, ctx) => {
    const message = v === "" ? REQUIRED : numberError(v, 3, 18);
    if (message) ctx.addIssue({ code: "custom", message });
  }),
  neurodiversityProfile: z.array(z.string()),
  otherNeeds: z.string(),
});
export type StudentValues = z.infer<typeof studentSchema>;
