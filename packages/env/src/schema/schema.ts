import * as z from "zod";

export const apiSchema = z.object({
  PORT: z.string().min(4),
  JWT_SECRET: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  ACCESS_TOKEN_HOURS_TO_EXPIRY: z.string().min(1),
  REFRESH_TOKEN_DAYS_TO_EXPIRY: z.string().min(1),
});
