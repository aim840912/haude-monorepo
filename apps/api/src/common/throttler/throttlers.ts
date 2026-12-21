import { SkipThrottle, type ThrottlerOptions } from '@nestjs/throttler';

/**
 * Rate limiting - multi-tier throttlers, registered in app.module.ts.
 */
export const THROTTLERS = [
  {
    name: 'short',
    ttl: 1000, // 1 second
    limit: 3, // max 3 requests per second
  },
  {
    name: 'medium',
    ttl: 10000, // 10 seconds
    limit: 20, // max 20 requests per 10 seconds
  },
  {
    name: 'long',
    ttl: 60000, // 1 minute
    limit: 100, // max 100 requests per minute
  },
] as const satisfies readonly ThrottlerOptions[];

/**
 * Exempt a controller or route from every throttler above.
 *
 * ⛔ Do not use bare `@SkipThrottle()`: it means `{ default: true }` and only
 * skips a throttler named "default". Ours are named, so it silently skips
 * nothing (Render's /health check got 429 on 2026-12-21 because of this).
 */
export const SkipAllThrottlers = () =>
  SkipThrottle(Object.fromEntries(THROTTLERS.map(({ name }) => [name, true])));
