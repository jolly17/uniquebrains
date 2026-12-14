import { z } from "zod";

// same list the course-files bucket accepts
export const FILE_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "audio/mpeg",
  "audio/mp4",
  "audio/wav",
  "video/mp4",
  "video/webm",
  "video/quicktime",
];

const base = {
  title: z.string().trim().min(1, "Add a title"),
  description: z.string(),
};

export const resourceSchema = z.discriminatedUnion("kind", [
  z.object({
    ...base,
    kind: z.literal("file"),
    file: z
      .instanceof(File, { message: "Choose a file" })
      .refine((f) => FILE_TYPES.includes(f.type), "That file type isn't supported")
      .refine((f) => f.size <= 10 * 1024 * 1024, "File must be 10MB or smaller"),
  }),
  z.object({
    ...base,
    kind: z.literal("link"),
    link: z
      .string()
      .trim()
      .regex(/^https?:\/\/[^\s/]+\S*$/i, "Enter a link starting with http:// or https://"),
  }),
]);
export type ResourceValues = z.infer<typeof resourceSchema>;
