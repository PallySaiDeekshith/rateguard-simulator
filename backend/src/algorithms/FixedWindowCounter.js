/**
 * Fixed Window Counter Rate Limiter
 *
 * Divides time into fixed, non-overlapping windows of `windowSizeMs`.
 * Each API key gets an independent counter that resets whenever time enters a new window.
 *
 * Complexity:
 * - Time: O(1) per request
 * - Space: O(1) per client (API key)
 *
 * Known weakness:
 * - Boundary burst problem: A client can send up to `limit` requests right before
 *   a window ends and another `limit` requests right after the next window begins,
 *   effectively achieving up to 2x `limit` requests inside a single rolling window.
 */
export class FixedWindowCounter {
  constructor() {
    /** @type {Map<string, { count: number, windowStartMs: number }>} */
    this.clients = new Map();
  }

  /**
   * Computes the aligned start timestamp for the fixed window containing `timestampMs`.
   * Aligning to multiples of `windowSizeMs` keeps window boundaries deterministic
   * for both simulated timestamps (starting at 0) and Unix epoch timestamps.
   */
  static getWindowStart(timestampMs, windowSizeMs) {
    return Math.floor(timestampMs / windowSizeMs) * windowSizeMs;
  }

  /**
   * Evaluates and records a single incoming request for `apiKey` at `timestampMs`.
   *
   * @param {string} apiKey
   * @param {number} timestampMs
   * @param {{ limit: number, windowSizeMs: number }} config
   */
  allowRequest(apiKey, timestampMs, config) {
    const { limit, windowSizeMs } = config;
    const alignedStart = FixedWindowCounter.getWindowStart(timestampMs, windowSizeMs);

    let state = this.clients.get(apiKey);

    if (!state) {
      state = { count: 0, windowStartMs: alignedStart };
      this.clients.set(apiKey, state);
    } else if (alignedStart !== state.windowStartMs && alignedStart > state.windowStartMs) {
      // Entered a newer fixed window (including large time jumps across multiple windows).
      state.count = 0;
      state.windowStartMs = alignedStart;
    }

    const allowed = state.count < limit;
    if (allowed) {
      state.count += 1;
    }

    const windowEndMs = state.windowStartMs + windowSizeMs;

    return {
      allowed,
      algorithm: 'fixed_window',
      apiKey,
      timestampMs,
      currentCount: state.count,
      limit,
      remaining: Math.max(0, limit - state.count),
      windowStartMs: state.windowStartMs,
      windowEndMs,
      resetInMs: Math.max(0, windowEndMs - timestampMs),
    };
  }

  /**
   * Returns the projected state for `apiKey` at `currentTimeMs` without consuming quota.
   */
  getState(apiKey, currentTimeMs, config) {
    const { limit, windowSizeMs } = config;
    const alignedStart = FixedWindowCounter.getWindowStart(currentTimeMs, windowSizeMs);
    const existing = this.clients.get(apiKey);

    let count = 0;
    let windowStartMs = alignedStart;

    if (existing && existing.windowStartMs >= alignedStart) {
      count = existing.count;
      windowStartMs = existing.windowStartMs;
    }

    const windowEndMs = windowStartMs + windowSizeMs;

    return {
      algorithm: 'fixed_window',
      apiKey,
      currentCount: count,
      limit,
      remaining: Math.max(0, limit - count),
      windowStartMs,
      windowEndMs,
      resetInMs: Math.max(0, windowEndMs - currentTimeMs),
    };
  }

  reset(apiKey) {
    if (apiKey) {
      this.clients.delete(apiKey);
    } else {
      this.clients.clear();
    }
  }
}
