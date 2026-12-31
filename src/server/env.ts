import path from "node:path";
import { z } from "zod";
import { check } from "@/lib/check.ts";

/** Railway sets this once the service has a volume, the only disk that survives a deploy. */
const disk = process.env["RAILWAY_VOLUME_MOUNT_PATH"] ?? "data";

const schema = z.object({
  PORT: z.coerce.number().int().default(3000),
  DATABASE_PATH: z.string().default(path.join(disk, "app.db")),
  HN_API_URL: z.url().default("https://hn.algolia.com/api/v1"),
});

export const env = check("environment", schema, process.env);
