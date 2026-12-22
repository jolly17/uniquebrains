import { z } from "zod";

import { email, notBlank } from "@/schema/auth";

export const onboardingSchema = z.object({
  firstName: notBlank("First name is required"),
  lastName: notBlank("Last name is required"),
  neurodiversityProfile: z.array(z.string()),
  bio: z.string(),
  otherNeurodiversity: z.string(),
});

// age range is left to the input's min/max, instructors don't see the field
export const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email,
  bio: z.string(),
  age: z.string(),
  expertise: z.array(z.string()),
  neurodiversityProfile: z.array(z.string()),
  interests: z.array(z.string()),
  otherExpertise: z.string(),
  otherInterest: z.string(),
});

export const publicIdentitySchema = z.object({
  publicName: z
    .string()
    .trim()
    .min(2, "Public name must be at least 2 characters")
    .max(80, "Public name must be 80 characters or fewer"),
});

export type OnboardingValues = z.infer<typeof onboardingSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
export type PublicIdentityValues = z.infer<typeof publicIdentitySchema>;
