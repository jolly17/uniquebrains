import { z } from "zod";

export const REPORT_KINDS = ["answer", "question", "listing", "profile"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

export const REPORT_REASONS = [
  "Spam or advertising",
  "Harassment or hate",
  "Unsafe or harmful advice",
  "Pretending to be a professional",
  "Private information",
  "Something else",
] as const;

export const reportSchema = z.object({
  reason: z.enum(REPORT_REASONS, { error: "Pick a reason" }),
  note: z.string().trim().max(800),
});

export type ReportValues = z.infer<typeof reportSchema>;
