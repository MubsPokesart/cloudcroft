import { Hono } from "hono";
import { greetings } from "./routes/greetings.ts";
import { health } from "./routes/health.ts";

export const routes = new Hono().route("/api/health", health).route("/api/greetings", greetings);

export type AppType = typeof routes;
export type { Greeting } from "./routes/greetings.ts";
