import type { Env } from "../env";
import { getDaysInfo } from "./apihz";

interface IDBCalendar {
    date: string;
    content: string;
}

export async function getDBCalendar(db: D1Database){
    const query = await db.prepare("SELECT * FROM calendar").all<IDBCalendar>();
    return query.results;
}

export async function getDBDateInfo(db: D1Database, date: string) {
    const query = await db.prepare("SELECT * FROM calendar WHERE date = ?")
        .bind(date)
        .all<IDBCalendar>();

    if(query.results.length > 0){
        return JSON.parse(query.results[0].content);
    }else{
        return null;
    }
}

export async function addDateRecord(db: D1Database, date: string, content: string) {
    const excu = await db.prepare("INSERT INTO calendar (date, content) VALUES (?, ?)")
        .bind(date, content)
        .run<IDBCalendar>();
    return excu;
}

export async function getDateService(env: Env, date: string) {
  const res = await getDBDateInfo(env.DB, date);

  if (res) {
    return res;
  }

  const dateInfo = await getDaysInfo(env, date);

  if (dateInfo.code === 200) {
    await addDateRecord(env.DB, date, JSON.stringify(dateInfo));
  }

  return dateInfo;
}
