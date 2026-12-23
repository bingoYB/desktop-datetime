/** Shown until the client bundle loads. Mirrors the clock so nothing jumps. */
export function DesktopSkeleton() {
  return (
    <div className="fixed inset-0 flex items-center bg-[#0d1016] p-[5vmin]" aria-label="正在加载">
      <div className="grid h-[min(44vh,30vw)] w-full grid-cols-4 gap-[2vw] portrait:h-[64vh] portrait:grid-cols-2">
        {[0, 1, 2, 3].map((digit) => (
          <div key={digit} className="rounded-[3vmin] bg-white/[0.045]" />
        ))}
      </div>
    </div>
  )
}
