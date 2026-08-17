import * as z from "zod";

export const apiSchema = z.object({
  PORT: z.string().min(4),
});
