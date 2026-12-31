import { createApi } from "./api.ts";
import { openDatabase } from "./database.ts";
import { env } from "./env.ts";

/** The API on the real database. `bun run dev` serves this next to the pages. */
export default createApi(openDatabase(env.DATABASE_PATH));
