import * as z from "zod";

export const apiSchema = z.object({
  PORT: z.string().min(4),
  JWT_SECRET: z.string().min(1),
  DATABASE_URL: z.string().min(1),
});
