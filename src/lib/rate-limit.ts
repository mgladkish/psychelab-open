export type RateLimitResult = Readonly<{
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: Date;
  retryAfterSeconds: number;
}>;

export interface RateLimiter {
  consume(
    key: string,
    policy: RateLimitPolicy,
    now?: Date,
  ): Promise<RateLimitResult>;
}

export type RateLimitPolicy = Readonly<{
  limit: number;
  windowMs: number;
  failureMode: "closed" | "open";
}>;

type Bucket = { timestamps: number[]; expiresAt: number };

export class InMemorySlidingWindowRateLimiter implements RateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private nextSweepAt = 0;

  async consume(
    key: string,
    policy: RateLimitPolicy,
    now = new Date(),
  ): Promise<RateLimitResult> {
    if (!key || policy.limit < 1 || policy.windowMs < 1)
      throw new Error("Invalid rate limit request");
    const currentTime = now.getTime();
    if (currentTime >= this.nextSweepAt) {
      for (const [bucketKey, candidate] of this.buckets) {
        if (candidate.expiresAt <= currentTime) this.buckets.delete(bucketKey);
      }
      this.nextSweepAt = currentTime + 60_000;
    }
    const earliest = currentTime - policy.windowMs;
    const bucket = this.buckets.get(key) ?? {
      timestamps: [],
      expiresAt: currentTime + policy.windowMs,
    };
    bucket.timestamps = bucket.timestamps.filter(
      (timestamp) => timestamp > earliest,
    );
    const allowed = bucket.timestamps.length < policy.limit;
    if (allowed) bucket.timestamps.push(currentTime);
    bucket.expiresAt =
      (bucket.timestamps.at(-1) ?? currentTime) + policy.windowMs;
    this.buckets.set(key, bucket);

    const resetTime = (bucket.timestamps[0] ?? currentTime) + policy.windowMs;
    return {
      allowed,
      limit: policy.limit,
      remaining: Math.max(0, policy.limit - bucket.timestamps.length),
      resetAt: new Date(resetTime),
      retryAfterSeconds: allowed
        ? 0
        : Math.max(1, Math.ceil((resetTime - currentTime) / 1_000)),
    };
  }

  clear(): void {
    this.buckets.clear();
    this.nextSweepAt = 0;
  }
}

/** Shared process-local limiter for public, non-persistent endpoints. */
export const publicRateLimiter = new InMemorySlidingWindowRateLimiter();
