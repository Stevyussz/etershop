/**
 * @file src/lib/rateLimit.ts
 * @description Bounded in-memory sliding-window rate limiter & throttle map per server instance.
 */
import type { NextRequest } from "next/server";

export function clientIp(req: NextRequest): string {
  return (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
}

export function createRateLimiter({
  windowMs,
  max,
  maxKeys = 2000,
}: {
  windowMs: number;
  max: number;
  maxKeys?: number;
}) {
  const hits = new Map<string, number[]>();

  const prune = (now: number) => {
    if (hits.size <= maxKeys) return;
    for (const [k, list] of hits) {
      const fresh = list.filter((t) => now - t < windowMs);
      if (fresh.length === 0) hits.delete(k);
      else hits.set(k, fresh);
    }
    if (hits.size > maxKeys) hits.clear();
  };

  const recent = (key: string, now: number) =>
    (hits.get(key) ?? []).filter((t) => now - t < windowMs);

  return {
    isLimited(key: string, now = Date.now()): boolean {
      return recent(key, now).length >= max;
    },
    record(key: string, now = Date.now()): void {
      prune(now);
      const list = recent(key, now);
      list.push(now);
      hits.set(key, list);
    },
    consume(key: string, now = Date.now()): boolean {
      prune(now);
      const list = recent(key, now);
      if (list.length >= max) {
        if (list.length > 0) hits.set(key, list);
        else hits.delete(key);
        return false;
      }
      list.push(now);
      hits.set(key, list);
      return true;
    },
    reset(key: string): void {
      hits.delete(key);
    },
  };
}

export function createThrottleMap(cooldownMs: number, maxKeys = 2000) {
  const last = new Map<string, number>();

  return {
    shouldRun(key: string, now = Date.now()): boolean {
      if (last.size > maxKeys) {
        for (const [k, ts] of last) {
          if (now - ts >= cooldownMs) last.delete(k);
        }
        if (last.size > maxKeys) last.clear();
      }
      const prev = last.get(key) ?? 0;
      if (now - prev <= cooldownMs) return false;
      last.set(key, now);
      return true;
    },
  };
}
