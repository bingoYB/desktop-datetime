import queryString from "query-string";
import { requireSecret, type Env } from "../env";

// https://www.6api.net/my/index
// Liupai data API

export interface ISolarTerms {
  jieqiid: number;
  name: string;
  pic: string;
  time: string;
}

export function getSolarTerms(env: Env, year: string | number) {
  const params = queryString.stringify({
    appkey: requireSecret(env, "LIUPAI_APP_KEY"),
    year,
  });
  return fetch("http://open.liupai.net/jieqi/query?" + params).then((res) =>
    res.json<{
      code: number;
      msg: string;
      result: {
        now: {
            name: string;
            time: string;
            lunar: string|number[]
        },
        list: ISolarTerms[];
        song: string;
      };
    }>()
  );
}
