import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";

export const notes = new Hono().post(
  "/",
  zValidator("json", z.object({ title: z.string().min(1) })),
  (c) => c.json(c.req.valid("json"), 201),
);
