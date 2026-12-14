import { z } from "zod";

const filled = (message: string) => z.string().trim().min(1, message);

export const topicSchema = z.object({
  name: filled("Please fill in all required fields"),
  description: filled("Please fill in all required fields"),
});
export type TopicValues = z.infer<typeof topicSchema>;

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
export const imageSchema = z
  .instanceof(File)
  .refine((f) => IMAGE_TYPES.includes(f.type), "Please choose a JPG, PNG, GIF or WebP photo")
  .refine((f) => f.size <= 5 * 1024 * 1024, "Photo must be 5MB or smaller");

export const questionSchema = z.object({
  title: filled("Please enter a question"),
  anonymous: z.boolean(),
  image: imageSchema.nullable(),
});
export type QuestionValues = z.infer<typeof questionSchema>;

export const replySchema = z.object({
  content: filled("Please enter a reply"),
  anonymous: z.boolean(),
  image: imageSchema.nullable(),
});
export type ReplyValues = z.infer<typeof replySchema>;

export const commentSchema = z.object({
  text: filled("Please enter a comment").min(3, "Comment must be at least 3 characters long"),
  anonymous: z.boolean(),
});
export type CommentValues = z.infer<typeof commentSchema>;
