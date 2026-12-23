import { SignJWT, importPKCS8 } from "jose";
import { requireSecret, type Env } from "../env";

/** QWeather expects a short-lived EdDSA token: https://dev.qweather.com/docs/configuration/authentication/ */
export async function generateToken(env: Env) {
  // Secrets pasted into a single line carry "\n" instead of real line breaks.
  const pem = requireSecret(env, "QWEATHER_PRIVATE_KEY").replace(/\\n/g, "\n");
  const privateKey = await importPKCS8(pem, "EdDSA");
  const iat = Math.floor(Date.now() / 1000) - 30;

  return new SignJWT({
    sub: requireSecret(env, "QWEATHER_PROJECT_ID"),
    iat,
    exp: iat + 900,
  })
    .setProtectedHeader({ alg: "EdDSA", kid: requireSecret(env, "QWEATHER_KEY_ID") })
    .sign(privateKey);
}

const ApiHost = "https://devapi.qweather.com";
export async function request<T>(env: Env, path: string, options?: RequestInit) {
  const token = await generateToken(env);
  const url = path.includes("http") ? path : `${ApiHost}${path}`;
  return fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options?.headers || null),
    },
  }).then((res) => res.json<T>());
}

export interface WeatherResponse {
  code: string;
  updateTime: string;
  fxLink: string;
  now: {
    obsTime: string;
    temp: string;
    feelsLike: string;
    icon: string;
    text: string;
    wind360: string;
    windDir: string;
    windScale: string;
    windSpeed: string;
    humidity: string;
    precip: string;
    pressure: string;
    vis: string;
    cloud: string;
    dew: string;
  };
  refer: {
    sources: string[];
    license: string[];
  };
}
export async function getNowWeather(env: Env, location: string) {
  return request<WeatherResponse>(env, "/v7/grid-weather/now?location=" + location);
}

interface CityResponse {
  code: string;
  location: {
    name: string;
    id: string;
    lat: string;
    lon: string;
    adm2: string;
    adm1: string;
    country: string;
    tz: string;
    utcOffset: string;
    isDst: string;
    type: string;
    rank: string;
    fxLink: string;
  }[];
  refer: { sources: string[]; license: string[] };
}
export async function getCityByLocation(env: Env, location: string) {
  return request<CityResponse>(
    env,
    `https://geoapi.qweather.com/v2/city/lookup?location=${location}`
  );
}

export async function get7DayWeather(env: Env, location: string) {
  return request<WeatherResponse>(env, "/v7/grid-weather/7d?location=" + location);
}
