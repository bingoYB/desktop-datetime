import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Env } from "./env";
import honoAppRoute from "./router";
import { getDateService } from "./service/db";
import { getDatesInMonth, getNextMonth } from "./utils";
import { RateLimiter } from "./utils/RateLimiter";

const app = new Hono<{ Bindings: Env }>();

app.use("/api/*", cors());
app.route("/api", honoAppRoute);

const worker: ExportedHandler<Env> = {
  fetch: app.fetch,
  /** Runs on the last day of each month and caches the almanac of the next one. */
  scheduled: async (_event, env, ctx) => {
    const rateLimiter = new RateLimiter(10, 70000);

    ctx.waitUntil(
      Promise.all(
        getDatesInMonth(getNextMonth(new Date())).map((date) =>
          rateLimiter.addCall(() => getDateService(env, date))
        )
      )
    );
  },
};

export default worker;
