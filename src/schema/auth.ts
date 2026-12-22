import { z } from "zod";

// same pattern the browser uses for type="email"
export const email = z.email({ pattern: z.regexes.html5Email, error: "Enter a valid email" });
export const notBlank = (message: string) => z.string().refine((v) => !!v.trim(), message);

const password = z.string().min(1, "Password is required");

export const loginSchema = z.object({ email, password });

export const forgotPasswordSchema = z.object({ email });

export const registerSchema = z
  .object({
    firstName: notBlank("First name is required"),
    lastName: notBlank("Last name is required"),
    email,
    password,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    error: "Passwords do not match",
  });

export const newPasswordSchema = z
  .object({
    newPassword: z.string().min(8, "Password must be at least 8 characters long."),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    error: "Passwords do not match.",
  });

export const deleteAccountSchema = z.object({
  password: z.string().optional(),
  confirmation: z.literal("DELETE", {
    error: "Type DELETE to confirm.",
  }),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type NewPasswordValues = z.infer<typeof newPasswordSchema>;
export type DeleteAccountValues = z.infer<typeof deleteAccountSchema>;
