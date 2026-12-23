/** Spreads calls out so that at most `limit` of them start per `interval` ms. */
export class RateLimiter {
  private queue: Array<() => void> = [];
  private callCount = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly limit: number,
    private readonly interval: number
  ) {}

  addCall<T>(call: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(() => call().then(resolve, reject));
      this.drain();
    });
  }

  private drain() {
    while (this.queue.length > 0 && this.callCount < this.limit) {
      this.callCount++;
      this.queue.shift()?.();
    }

    if (this.queue.length > 0 && !this.timer) {
      this.timer = setTimeout(() => {
        this.timer = null;
        this.callCount = 0;
        this.drain();
      }, this.interval);
    }
  }
}
