import { Hono } from "hono";

export const notes = new Hono().post("/", async (c) => {
  const body: unknown = await c.req.json();
  return c.json({ received: body !== null });
});
