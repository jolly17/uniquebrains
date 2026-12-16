import { z } from "zod";

export const PROOF_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX_PROOF = 5 * 1024 * 1024;

const text = (label: string, min = 2, max = 200) =>
  z.string().trim().min(min, `Add ${label}`).max(max);

export const claimSchema = z.object({
  profession: text("your profession", 2, 100),
  organization: text("your organization"),
  contact: text("a work email or website", 3),
  license: text("your license or registration number", 2, 100),
  licenseExpiresAt: z
    .string()
    .refine((v) => !v || !Number.isNaN(Date.parse(v)), "Use a valid date"),
  proofLink: z
    .string()
    .trim()
    .max(500)
    .refine((v) => !v || /^https?:\/\//i.test(v), "Use a link that starts with https://"),
  proofFile: z
    .instanceof(File)
    .refine((f) => PROOF_TYPES.includes(f.type), "Use a PDF, JPG, PNG or WebP")
    .refine((f) => f.size <= MAX_PROOF, "Keep it under 5 MB")
    .optional(),
});

const optionalUrl = z
  .string()
  .trim()
  .refine((v) => !v || /^https?:\/\//i.test(v), "Use a link that starts with https://");

export const cardSchema = z.object({
  phone: z.string().trim().max(50),
  email: z
    .string()
    .trim()
    .refine((v) => !v || z.email().safeParse(v).success, "Enter a valid email"),
  website: optionalUrl,
  hours: z.string().trim().max(500),
  description: z.string().trim().max(2000),
  services: z.string().trim().max(500),
});

export const disputeSchema = z.object({
  message: z.string().trim().min(10, "Tell us a little more").max(1000),
});

export type DisputeValues = z.infer<typeof disputeSchema>;
export type ClaimValues = z.infer<typeof claimSchema>;
export type CardValues = z.infer<typeof cardSchema>;
