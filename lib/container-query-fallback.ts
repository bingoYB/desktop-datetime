/**
 * Container queries for browsers without them: Safari before 16, which is as far
 * as an iPhone 7 or an iPad Air 2 can be updated. Part of the main bundle: the
 * layout is broken until this has run, so it must not wait for another download.
 *
 * Those browsers drop every `@container` rule and `cqw`/`cqh` length, so this reads
 * the original stylesheets and inserts a copy that uses attributes and custom
 * properties instead, then keeps both up to date with the size of each container.
 *
 * It covers what dashboard.css uses, not the whole specification: a container is
 * named after its class (`.panel` when the query has no name), selectors inside a
 * query only mention what is below the container, and conditions are min-/max-
 * width, height or aspect-ratio joined with `and`.
 */

const CONTAINERS = ".panel, .day"
const DEFAULT_CONTAINER = "panel"

const conditions: string[] = []
let isStarted = false

function matches(condition: string, width: number, height: number): boolean {
  const features = [
    ...condition.matchAll(/(min|max)-(width|height|aspect-ratio)\s*:\s*([\d.]+)(?:px)?(?:\s*\/\s*([\d.]+))?/g),
  ]
  return (
    features.length > 0 &&
    features.every(([, bound, feature, value, divisor = "1"]) => {
      const actual = feature === "width" ? width : feature === "height" ? height : width / height
      const limit = Number(value) / Number(divisor)
      return bound === "min" ? actual >= limit : actual <= limit
    })
  )
}

/** Index just past the brace that closes the block opened at `open`. */
function findBlockEnd(css: string, open: number): number {
  let depth = 0
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1
    if (css[index] === "}") depth -= 1
    if (depth === 0) return index + 1
  }
  return css.length
}

function rewriteQueries(css: string): string {
  let result = ""
  let position = 0

  for (;;) {
    const start = css.indexOf("@container", position)
    if (start === -1) return result + css.slice(position)

    const open = css.indexOf("{", start)
    const end = findBlockEnd(css, open)
    const prelude = css.slice(start + "@container".length, open).trim()
    const name = /^[\w-]+/.exec(prelude)?.[0] ?? DEFAULT_CONTAINER
    const id = conditions.push(prelude) - 1

    // :where() adds no specificity, so the cascade stays as written.
    const scope = `:where(.${name}[data-container~="${id}"])`
    const rules = css
      .slice(open + 1, end - 1)
      .replace(/([^{}]+)(\{[^{}]*\})/g, (_, selectors: string, body: string) =>
        selectors.split(",").map((selector) => `${scope} ${selector.trim()}`).join(",") + body
      )

    result += css.slice(position, start) + rules
    position = end
  }
}

function rewrite(css: string): string {
  return rewriteQueries(css.replace(/\/\*[\s\S]*?\*\//g, ""))
    .replace(/container(-type)?\s*:[^;{}]*\bsize\b/g, "contain:size")
    .replace(/(-?[\d.]+)cq([wh])\b/g, "calc($1 * var(--cq$2))")
}

async function rewriteStylesheet(link: HTMLLinkElement) {
  // The page has just loaded this file, so take that copy instead of asking the server again.
  const response = await fetch(link.href, { cache: "force-cache" })
  const css = await response.text()
  if (!response.ok || !css.includes("@container")) return

  const style = document.createElement("style")
  style.textContent = rewrite(css)
  link.after(style)
}

function observeContainers() {
  const observed = new Set<Element>()

  const resizes = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      const { width, height } = contentRect
      const { style, dataset } = target as HTMLElement
      style.setProperty("--cqw", `${width / 100}px`)
      style.setProperty("--cqh", `${height / 100}px`)
      dataset.container = conditions
        .flatMap((condition, id) => (matches(condition, width, height) ? [id] : []))
        .join(" ")
    }
  })

  const update = () => {
    for (const element of observed) {
      if (element.isConnected) continue
      resizes.unobserve(element)
      observed.delete(element)
    }
    for (const element of document.querySelectorAll(CONTAINERS)) {
      if (observed.has(element)) continue
      resizes.observe(element)
      observed.add(element)
    }
  }

  update()
  new MutationObserver(update).observe(document.body, { childList: true, subtree: true })
}

export async function startContainerQueryFallback() {
  if (isStarted) return
  isStarted = true

  const links = document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')
  await Promise.allSettled([...links].map(rewriteStylesheet))
  observeContainers()
}
