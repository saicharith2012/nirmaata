import { apiSchema } from "./schema/schema";

export function parseAPIEnv() {
  const result = apiSchema.safeParse(process.env);

  if (!result.success) {
    console.log(`Missing env variable ${result.error.issues[0]?.path}`);
    process.exit(1);
  }

  return result.data;
}
