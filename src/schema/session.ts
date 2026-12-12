import { z } from "zod";

// an empty date or time can't become a timestamp
const stamp = (message: string) => z.string().min(1, message);

export const sessionEditSchema = z.object({
  title: z.string(),
  date: stamp("Failed to update session"),
  time: stamp("Failed to update session"),
  duration: z.string(),
});
export type SessionEditValues = z.infer<typeof sessionEditSchema>;

export const newSessionSchema = z.object({
  date: stamp("Please fill in date and time"),
  time: stamp("Please fill in date and time"),
  topic: z.string(),
});
export type NewSessionValues = z.infer<typeof newSessionSchema>;
