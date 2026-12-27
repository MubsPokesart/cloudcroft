import type { z } from "zod";
import { check } from "./check.ts";

/** Reads JSON from a site we do not control: ten seconds at most, and checked before anyone uses it. */
export async function fetchJson<S extends z.ZodType>(
  url: string,
  schema: S,
  init: RequestInit = {},
): Promise<z.output<S>> {
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000), ...init });
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${url}`);
  return check(`answer from ${url}`, schema, await response.json());
}
