import type { Input } from "hono/types";

declare module "hono/request" {
  /** A body is `unknown` until `zValidator` has checked it. Hono's own type lets you claim any shape. */
  interface HonoRequest<P extends string = "/", I extends Input["out"] = {}> {
    json(): Promise<unknown>;
  }
}
