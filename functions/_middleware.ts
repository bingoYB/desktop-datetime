// Runs on Cloudflare Pages only. The site moved to a Worker (see server/), so the
// old address forwards there. Delete this together with the Pages project.
const OLD_HOST = "desktop-datetime.pages.dev"
const NEW_ORIGIN = "https://desktop-datetime.imbingo.top"

interface PagesContext {
  request: Request
  next: () => Promise<Response>
}

export function onRequest({ request, next }: PagesContext) {
  const { hostname, pathname, search } = new URL(request.url)

  return hostname === OLD_HOST
    ? Response.redirect(`${NEW_ORIGIN}${pathname}${search}`, 302)
    : next()
}
