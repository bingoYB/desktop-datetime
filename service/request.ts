/** All requests go directly to public HTTPS endpoints, without credentials. */
export async function requestJson<T>(url: URL, signal?: AbortSignal): Promise<T> {
  if (signal?.aborted) throw new DOMException("请求已取消", "AbortError")
  const controller = new AbortController()
  const abort = () => controller.abort()
  const timeout = setTimeout(abort, 12_000)
  signal?.addEventListener("abort", abort)
  try {
    const response = await fetch(url, { signal: controller.signal, credentials: "omit" })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json() as T
  } catch (error) {
    if (controller.signal.aborted && !signal?.aborted) throw new Error("请求超时")
    throw error
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener("abort", abort)
  }
}
