import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";

export const GreetingQuerySchema = z.object({
  name: z.string().trim().min(1).max(64).default("world"),
});

export const CreateGreetingSchema = z.object({
  name: z.string().trim().min(1).max(64),
});

export interface Greeting {
  readonly message: string;
  readonly name: string;
}

export function greet(name: string): Greeting {
  return { message: `Hello, ${name}!`, name };
}

export const greetings = new Hono()
  .get("/", zValidator("query", GreetingQuerySchema), (c) => {
    const { name } = c.req.valid("query");
    return c.json(greet(name));
  })
  .post("/", zValidator("json", CreateGreetingSchema), (c) => {
    const { name } = c.req.valid("json");
    return c.json(greet(name), 201);
  });
