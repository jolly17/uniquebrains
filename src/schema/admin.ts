import { z } from "zod";

const filled = (message: string) => z.string().trim().min(1, message);
// checks for blanks but sends the text as typed
const notBlank = (message: string) => z.string().refine((v) => !!v.trim(), message);

export const topicDetailsSchema = z.object({
  name: filled("Please fill in all fields"),
  description: filled("Please fill in all fields"),
});
export type TopicDetailsValues = z.infer<typeof topicDetailsSchema>;

export const topicImageSchema = z.object({
  imageUrl: filled("Please enter a valid image URL"),
});
export type TopicImageValues = z.infer<typeof topicImageSchema>;

export const bulkEmailSchema = z.object({
  subject: notBlank("Please fill in both subject and message"),
  message: notBlank("Please fill in both subject and message"),
});
export type BulkEmailValues = z.infer<typeof bulkEmailSchema>;

export const benefitSourceSchema = z.object({
  company: filled("Please fill in all fields"),
  url: filled("Please fill in all fields"),
  category: z.string(),
  country: z.string(),
});
export type BenefitSourceValues = z.infer<typeof benefitSourceSchema>;

// edit modal rows: only required keys are checked, the rest pass through
export const rowSchema = (required: string[]) =>
  z.looseObject(
    Object.fromEntries(
      required.map((key) => [
        key,
        z.custom<unknown>((v) => v != null && v !== "", "This field is required"),
      ]),
    ),
  );
