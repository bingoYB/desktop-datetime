import { Hono } from "hono";
import { getTodayInfo } from "../service/apihz";
import { getSolarTerms } from "../service/6api";
import { get7DayWeather, getCityByLocation, getNowWeather } from "../service/weather";
import { getDateService } from "../service/db";
import type { Env } from "../env";
import { getDatesInMonth } from "../utils";

const honoAppRoute = new Hono<{ Bindings: Env }>();

honoAppRoute.get("/", (c) => {
  return c.text("Hello Hono!");
});

honoAppRoute.get("/today", async (c) => {
  return c.json(await getTodayInfo(c.env));
});

honoAppRoute.get("/month", async (c) => {
  const month = c.req.query("month");
  if (!month) {
    return c.json({
      code: 400,
      message: "month is required",
    });
  }

  // Every date of the month
  const data = await Promise.all(
    getDatesInMonth(month).map(async (date) => {
      return getDateService(c.env, date);
    })
  );

  return c.json({
    code: 200,
    message: "success",
    data: data,
  });
});

// Almanac of a single date
honoAppRoute.get("/date", async (c) => {
  const date = c.req.query("date");

  if (!date) {
    return c.json({
      code: 400,
      message: "date is required",
    });
  }

  const res = await getDateService(c.env, date);

  return c.json(res);
});

// The 24 solar terms of a year
honoAppRoute.get("/solar-terms", async (c) => {
  return c.json(await getSolarTerms(c.env, c.req.query("year") as string));
});

honoAppRoute.get("/weather/now", async (c) => {
  const location = c.req.query("location");

  if (!location) {
    return c.json({
      code: 400,
      message: "location is required",
    });
  }
  const res = await getNowWeather(c.env, location);

  return c.json(res);
});

honoAppRoute.get("/weather/7day", async (c) => {
  const location = c.req.query("location");

  if (!location) {
    return c.json({
      code: 400,
      message: "location is required",
    });
  }
  const res = await get7DayWeather(c.env, location);

  return c.json(res);
});

honoAppRoute.get("/city/lookup", async (c) => {
  const location = c.req.query("location");

  if (!location) {
    return c.json({
      code: 400,
      message: "location is required",
    });
  }

  const res = await getCityByLocation(c.env, location);

  return c.json(res);
});

export default honoAppRoute;
