import * as z from "zod";

// API routes schema validators
export const signupSchema = z.object({
  email: z.email().min(1, "Please enter your email."),
  password: z
    .string()
    .min(8, { message: "Password must be at least 8 characters long" })
    .max(30, { message: "Password cannot exceed 30 characters" })
    .regex(/[A-Z]/, {
      message: "Password must contain at least one uppercase letter",
    })
    .regex(/[a-z]/, {
      message: "Password must contain at least one lowercase letter",
    })
    .regex(/[0-9]/, { message: "Password must contain at least one number" })
    .regex(/[^A-Za-z0-9]/, {
      message: "Password must contain at least one special character",
    }),
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email.").min(1, "Please enter your email."),
  password: z.string().min(1, "Please enter your password."),
});
