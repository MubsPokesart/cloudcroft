import { parseJson } from "@croft/core/schema";
import { z } from "zod";

export function readsCleanly(text: string): boolean {
  return parseJson("demo count", z.number(), text).ok;
}
