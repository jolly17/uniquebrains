import { z } from "zod";

import { FILE_TYPES } from "./resource";

const filled = (message: string) => z.string().trim().min(1, message);

export const homeworkSchema = z.object({
  title: filled("Please add a title"),
  description: filled("Please say what to do"),
  dueDate: z.string(), // a day, or "" for none
  submissionType: z.enum(["text", "file", "checkmark"]),
});
export type HomeworkValues = z.infer<typeof homeworkSchema>;

export const MAX_FILE_MB = 10;

const work = z.object({ content: z.string(), file: z.instanceof(File).nullable() });
export type WorkValues = z.infer<typeof work>;

export const workSchemas = {
  text: work.extend({ content: filled("Please write your answer") }),
  file: work.extend({
    file: work.shape.file.superRefine((file, ctx) => {
      const problem = !file
        ? "Please choose a file"
        : file.size > MAX_FILE_MB * 1024 * 1024
          ? `This file is too big. The limit is ${MAX_FILE_MB}MB`
          : !FILE_TYPES.includes(file.type)
            ? "This kind of file can't be uploaded"
            : null;
      if (problem) ctx.addIssue({ code: "custom", message: problem });
    }),
  }),
  checkmark: work,
};

export const feedbackSchema = z.object({ feedback: filled("Please write some feedback") });
export type FeedbackValues = z.infer<typeof feedbackSchema>;
