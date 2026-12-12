import { z } from "zod";

const filled = (message: string) => z.string().trim().min(1, message);

export const topicSchema = z.object({
  name: filled("Please fill in all required fields"),
  description: filled("Please fill in all required fields"),
});
export type TopicValues = z.infer<typeof topicSchema>;

// image type and size are checked when the file is picked
export const questionSchema = z.object({
  title: filled("Please enter a question"),
  anonymous: z.boolean(),
  image: z.instanceof(File).nullable(),
});
export type QuestionValues = z.infer<typeof questionSchema>;

export const replySchema = z.object({
  content: filled("Please enter a reply"),
  anonymous: z.boolean(),
});
export type ReplyValues = z.infer<typeof replySchema>;

export const commentSchema = z.object({
  text: filled("Please enter a comment").min(3, "Comment must be at least 3 characters long"),
  anonymous: z.boolean(),
});
export type CommentValues = z.infer<typeof commentSchema>;
