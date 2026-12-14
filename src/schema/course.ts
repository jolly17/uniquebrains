import { z } from "zod";

// wording follows the browser's own validation bubbles
const REQUIRED = "Please fill out this field.";
const CHOOSE = "Please select an item in the list.";

// what the browser enforced on <input type="number">
export function numberError(value: string | number, min: number, max = Infinity, step = 1) {
  const n = Number(value);
  if (n < min) return `Value must be greater than or equal to ${min}.`;
  if (n > max) return `Value must be less than or equal to ${max}.`;
  if ((n - min) % step === 0) return "";
  return step === 1 ? "Please enter a whole number." : `Please enter a multiple of ${step}.`;
}

function linkError(link: string) {
  if (!link.trim()) return "";
  try {
    new URL(link);
  } catch {
    return "Please enter a valid meeting link URL (e.g., https://zoom.us/j/...)";
  }
  return /^https?:\/\//.test(link) ? "" : "Meeting link must start with http:// or https://";
}

// stored numbers stay numbers until edited, the service compares them as they are
const numeric = z.union([z.string(), z.number()]);
const required = z.string().min(1, REQUIRED);
const chosen = z.string().min(1, CHOOSE);
const beforeStart = "End date must be on or after the start date.";

const basics = {
  title: required,
  description: required,
  category: chosen,
  ageGroup: chosen,
  enrollmentLimit: numeric.superRefine((v, ctx) => {
    const message = v === "" ? "" : numberError(v, 1);
    if (message) ctx.addIssue({ code: "custom", message });
  }),
  price: numeric.refine((v) => Number(v) >= 0, "Value must be greater than or equal to 0."),
  currency: z.string(),
  paymentInstructions: z.string().max(2000, "Please keep this under 2000 characters."),
};

function needsHowToPay(
  v: { price: string | number; paymentInstructions: string },
  ctx: z.RefinementCtx,
) {
  if (Number(v.price) > 0 && !v.paymentInstructions.trim()) {
    ctx.addIssue({ code: "custom", path: ["paymentInstructions"], message: REQUIRED });
  }
}

export const createCourseSchema = z
  .object({
    ...basics,
    courseType: z.string(),
    sessionDuration: chosen,
    sessionTime: z.string().min(1, "Session time is required"),
    timezone: chosen,
    startDate: required,
    frequency: z.string(),
    selectedDays: z.array(z.string()),
    endDate: z.string(),
  })
  .superRefine((v, ctx) => {
    needsHowToPay(v, ctx);
    if (v.endDate && v.endDate < v.startDate) {
      ctx.addIssue({ code: "custom", path: ["endDate"], message: beforeStart });
    }
  });
export type CreateCourseValues = z.infer<typeof createCourseSchema>;

export const editCourseSchema = z
  .object({
    ...basics,
    courseType: z.string(),
    sessionDuration: numeric,
    sessionTime: z.string(),
    timezone: z.string(),
    meetingLink: z.string().superRefine((v, ctx) => {
      const message = linkError(v);
      if (message) ctx.addIssue({ code: "custom", message });
    }),
    startDate: z.string(),
    repeatEvery: numeric,
    repeatUnit: z.string(),
    selectedDays: z.array(z.string()),
    endDate: z.string(),
    hasEndDate: z.boolean(),
  })
  .superRefine((v, ctx) => {
    needsHowToPay(v, ctx);
    // the schedule fields only show for group courses
    if (v.courseType !== "group") return;
    const fail = (path: string, message: string) => {
      if (message) ctx.addIssue({ code: "custom", path: [path], message });
    };
    const check = (path: string, value: string | number, ...range: [number, number?, number?]) =>
      fail(path, value === "" ? REQUIRED : numberError(value, ...range));

    check("sessionDuration", v.sessionDuration, 15, Infinity, 15);
    check("repeatEvery", v.repeatEvery, 1, 52);
    fail("timezone", v.timezone ? "" : CHOOSE);
    fail("startDate", v.startDate ? "" : REQUIRED);
    if (!v.hasEndDate) return;
    if (!v.endDate) fail("endDate", REQUIRED);
    else if (v.endDate < v.startDate) fail("endDate", beforeStart);
  });
export type EditCourseValues = z.infer<typeof editCourseSchema>;

const titleAndDescription = z.string().min(1, "Please fill in title and description");

// the details tab on the manage page only insists on these two
export const courseDetailsSchema = z
  .object({
    price: basics.price,
    currency: basics.currency,
    paymentInstructions: basics.paymentInstructions,
    title: titleAndDescription,
    description: titleAndDescription,
    category: z.string(),
    ageGroup: z.string(),
    enrollmentLimit: numeric,
    sessionDuration: numeric,
    sessionTime: z.string(),
    selectedDays: z.array(z.string()),
    timezone: z.string(),
    meetingLink: z.string(),
    endDate: z.string(),
    frequency: z.string(),
  })
  .superRefine(needsHowToPay);
export type CourseDetailsValues = z.infer<typeof courseDetailsSchema>;
