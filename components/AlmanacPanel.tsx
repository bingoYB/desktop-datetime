import { Fragment, type CSSProperties } from "react"
import type { Almanac } from "@/lib/lunar-calendar"

function Actions({ kind, items }: { kind: "宜" | "忌"; items: string[] }) {
  return (
    <div className="almanac-actions" data-kind={kind === "宜" ? "yi" : "ji"}>
      <dt>{kind}</dt>
      <dd title={items.join("、")}>
        {items.length === 0 && "无"}
        {items.map((item) => (
          // Terms never break; the space between them is where lines wrap.
          <Fragment key={item}>
            <span>{item}</span>{" "}
          </Fragment>
        ))}
      </dd>
    </div>
  )
}

export function AlmanacPanel({ almanac }: { almanac: Almanac }) {
  const { nextTerm, currentTerm } = almanac
  const lunarDate = `${almanac.lunarMonth}${almanac.lunarDay}`

  return (
    <section className="panel almanac" aria-label="黄历">
      <div className="almanac-inner">
        <p className="almanac-date" style={{ "--characters": lunarDate.length } as CSSProperties}>
          {lunarDate}
        </p>
        <p className="almanac-ganzhi">
          <span>{almanac.yearGanZhi}{almanac.zodiac}年</span>
          <span>{almanac.monthGanZhi}月</span>
          <span>{almanac.dayGanZhi}日</span>
        </p>
        <div className="almanac-body">
          <dl>
            <Actions kind="宜" items={almanac.yi} />
            <Actions kind="忌" items={almanac.ji} />
          </dl>
          <p className="almanac-term">
            {currentTerm ? (
              <strong>今日{currentTerm}</strong>
            ) : (
              <span>
                <strong>{nextTerm.name}</strong> 还有 {nextTerm.days} 天
              </span>
            )}
            <span>{almanac.clash}</span>
          </p>
        </div>
      </div>
    </section>
  )
}
