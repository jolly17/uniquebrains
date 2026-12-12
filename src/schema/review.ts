import { z } from "zod";

const rating = z.number().min(1).max(5);

export const resourceReviewSchema = z.object({
  rating,
  reviewText: z
    .string()
    .max(1000)
    .refine((v) => !!v.trim(), "Please write your review"),
  isAnonymous: z.boolean(),
});

export const courseReviewSchema = z.object({
  rating,
  comment: z.string().min(1, "Please write your review"),
});

export type ResourceReviewValues = z.infer<typeof resourceReviewSchema>;
export type CourseReviewValues = z.infer<typeof courseReviewSchema>;
