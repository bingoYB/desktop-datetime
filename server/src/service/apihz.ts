import queryString from "query-string";
import { requireSecret, type Env } from "../env";

// https://www.apihz.cn/user/index.php
// Apihz "API box"

function getCredentials(env: Env) {
  return { id: requireSecret(env, "APIHZ_ID"), key: requireSecret(env, "APIHZ_KEY") };
}

/**
 * https://www.apihz.cn/api/timegetdayh.html
 */
interface ITodayInfo {
  code: number;
  msg?: string;
  ynian?: string;
  yyue?: string;
  yri?: string;
  zi0?: string;
}

export interface IDateInfoResponse {
  code: number;
  ynian: string;
  yyue: string;
  yri: string;
  nyue: string;
  nri: string;
  ganzhinian: string;
  ganzhiyue: string;
  ganzhiri: string;
  xingqi: string;
  yi: string;
  ji: string;
  jieri: string;
  shengxiao: string;
  xingzuo: string;
  xiangchong: string;
  jijie: string;
  nianwuxing: string;
  yuewuxing: string;
  riwuxing: string;
  xingxiu: string;
  liuyao: string;
  shiershen: string;
  rulueri: string;
  yisilan: string;
  pengzu: string;
  taishen: string;
  jieqi: string;
  jieqimsg: string;
}

export function getTodayInfo(env: Env) {
  const verifyStr = queryString.stringify(getCredentials(env));
  return fetch("https://cn.apihz.cn/api/time/getday.php?" + verifyStr).then(
    (res) => res.json<ITodayInfo>()
  ).catch(() => {
    return {
      code: 0,
      msg: "接口请求失败",
    }
  });
}

export function getDaysInfo(env: Env, date: string){
    const [nian, yue, ri] = date.split("-");
    const params = queryString.stringify({
        ...getCredentials(env),
        nian,
        yue,
        ri,
    });
    return fetch("https://cn.apihz.cn/api/time/getzdday.php?" + params).then(
        (res) => res.json<IDateInfoResponse>()
    ).catch(() => {
        return {
          code: 0,
          msg: "接口请求失败",
        }
    });
}
