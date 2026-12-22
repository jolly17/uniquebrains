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

const optionalEmail = z
  .string()
  .trim()
  .refine((v) => !v || z.email().safeParse(v).success, "Enter a valid email");

const milestoneEnum = z.enum([
  "diagnosis",
  "therapies",
  "education",
  "trainings",
  "ngo-advocacy",
  "care-home",
  "jobs-livelihood",
]);

export const cardSchema = z.object({
  phone: z.string().trim().max(50),
  email: optionalEmail,
  website: optionalUrl,
  hours: z.string().trim().max(500),
  description: z.string().trim().max(2000),
  services: z.string().trim().max(500),
});

export const disputeSchema = z.object({
  message: z.string().trim().min(10, "Tell us a little more").max(1000),
});

export const findPracticeSchema = z.object({
  name: text("a practice or organization name", 2, 200),
  city: z.string().trim().max(100).optional(),
  milestone: milestoneEnum.optional(),
});

export const createPracticeSchema = z
  .object({
    kind: z.enum(["practice", "solo", "organization"]),
    name: text("a practice or display name", 2, 200),
    milestone: milestoneEnum,
    serviceMode: z.enum(["in_person", "online", "both"]),
    address: z.string().trim().max(300).optional(),
    city: z.string().trim().max(100).optional(),
    state: z.string().trim().max(100).optional(),
    country: z.string().trim().max(100).optional(),
    lat: z.number().min(-90).max(90).nullable().optional(),
    lng: z.number().min(-180).max(180).nullable().optional(),
    phone: z.string().trim().max(50).optional(),
    email: optionalEmail.optional(),
    website: optionalUrl.optional(),
    description: z.string().trim().max(2000).optional(),
    services: z.string().trim().max(500).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.serviceMode !== "online") {
      if (!v.address?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["address"],
          message: "Add a street address for in-person or hybrid care",
        });
      }
      if (v.lat == null || v.lng == null) {
        ctx.addIssue({
          code: "custom",
          path: ["lat"],
          message: "Select a valid location so families can find you on the map",
        });
      }
    }
  });

export const credentialSchema = z.object({
  country: z.string().trim().max(100).optional(),
  regulator: z.string().trim().max(150).optional(),
  profession: text("your profession", 2, 100),
  organization: z.string().trim().max(200).optional(),
  license: text("your license or registration number", 2, 100),
  licenseExpiresAt: z
    .string()
    .refine((v) => !v || !Number.isNaN(Date.parse(v)), "Use a valid date"),
  proofLink: z
    .string()
    .trim()
    .max(500)
    .refine((v) => !v || /^https?:\/\//i.test(v), "Use a link that starts with https://")
    .optional(),
  proofFile: z
    .instanceof(File)
    .refine((f) => PROOF_TYPES.includes(f.type), "Use a PDF, JPG, PNG or WebP")
    .refine((f) => f.size <= MAX_PROOF, "Keep it under 5 MB")
    .optional(),
  notes: z.string().trim().max(500).optional(),
});

export const workEmailSchema = z.object({
  email: z.string().trim().pipe(z.email("Enter a valid work email")),
});

export const disputeResolutionSchema = z.object({
  resolution: z.string().trim().min(5, "Add a brief resolution note").max(1000),
});

export const reviewReplySchema = z.object({
  reply: z.string().trim().min(2, "Write a reply").max(1000),
});

export type DisputeValues = z.infer<typeof disputeSchema>;
export type ClaimValues = z.infer<typeof claimSchema>;
export type CardValues = z.infer<typeof cardSchema>;
export type FindPracticeValues = z.infer<typeof findPracticeSchema>;
export type CreatePracticeValues = z.infer<typeof createPracticeSchema>;
export type CredentialValues = z.infer<typeof credentialSchema>;
export type WorkEmailValues = z.infer<typeof workEmailSchema>;
export type DisputeResolutionValues = z.infer<typeof disputeResolutionSchema>;
export type ReviewReplyValues = z.infer<typeof reviewReplySchema>;
