/**
 * Sliding Window Counter Rate Limiter
 *
 * Approximates a true sliding-window log in O(1) time and O(1) space per client.
 * Instead of storing every request timestamp, it tracks only the request count of
 * the previous fixed window and the current fixed window, then computes a weighted
 * sum based on how much of the current window has elapsed:
 *
 *   Estimated Requests =
 *     Previous Window Count * (1 - elapsedTime / windowSize) + Current Window Count
 *
 * Note on approximation:
 * This assumes requests in the previous window were distributed evenly across it.
 * That makes it an approximation of a true sliding-window log, trading minor
 * estimation error for constant O(1) memory and O(1) processing time.
 *
 * Complexity:
 * - Time: O(1) per request
 * - Space: O(1) per client (API key)
 */
export class SlidingWindowCounter {
  constructor() {
    /** @type {Map<string, { previousCount: number, currentCount: number, currentWindowStartMs: number }>} */
    this.clients = new Map();
  }

  static getWindowStart(timestampMs, windowSizeMs) {
    return Math.floor(timestampMs / windowSizeMs) * windowSizeMs;
  }

  /**
   * Computes projected window counts at `timestampMs` without mutating state.
   */
  _projectWindowState(existing, timestampMs, windowSizeMs) {
    const alignedStart = SlidingWindowCounter.getWindowStart(timestampMs, windowSizeMs);

    if (!existing) {
      return {
        previousCount: 0,
        currentCount: 0,
        currentWindowStartMs: alignedStart,
      };
    }

    if (alignedStart > existing.currentWindowStartMs) {
      const windowsElapsed = Math.round(
        (alignedStart - existing.currentWindowStartMs) / windowSizeMs
      );

      if (windowsElapsed === 1) {
        // Rolled into the immediately following window: previous currentCount becomes previousCount.
        return {
          previousCount: existing.currentCount,
          currentCount: 0,
          currentWindowStartMs: alignedStart,
        };
      }

      // Large time jump (2+ windows elapsed): the immediately preceding window had 0 requests.
      return {
        previousCount: 0,
        currentCount: 0,
        currentWindowStartMs: alignedStart,
      };
    }

    return {
      previousCount: existing.previousCount,
      currentCount: existing.currentCount,
      currentWindowStartMs: existing.currentWindowStartMs,
    };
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
    const projected = this._projectWindowState(
      this.clients.get(apiKey),
      timestampMs,
      windowSizeMs
    );

    const elapsedMs = Math.max(0, timestampMs - projected.currentWindowStartMs);
    // Computing (windowSizeMs - elapsedMs) / windowSizeMs is algebraically identical to
    // 1 - (elapsedMs / windowSizeMs) while avoiding extra IEEE-754 subtraction drift.
    const weight = Math.max(0, Math.min(1, (windowSizeMs - elapsedMs) / windowSizeMs));
    const estimatedBefore =
      Math.round((projected.previousCount * weight + projected.currentCount) * 1e6) / 1e6;

    const allowed = estimatedBefore < limit;
    if (allowed) {
      projected.currentCount += 1;
    }

    this.clients.set(apiKey, projected);

    const estimatedAfter =
      Math.round((projected.previousCount * weight + projected.currentCount) * 1e6) / 1e6;

    return {
      allowed,
      algorithm: 'sliding_window',
      apiKey,
      timestampMs,
      previousCount: projected.previousCount,
      currentCount: projected.currentCount,
      currentWindowStartMs: projected.currentWindowStartMs,
      elapsedMs,
      windowSizeMs,
      weight: Math.round(weight * 1e6) / 1e6,
      estimatedCountBefore: estimatedBefore,
      estimatedCount: estimatedAfter,
      limit,
      remainingEstimated: Math.round(Math.max(0, limit - estimatedAfter) * 1e4) / 1e4,
    };
  }

  /**
   * Returns the projected state for `apiKey` at `currentTimeMs` without consuming quota.
   */
  getState(apiKey, currentTimeMs, config) {
    const { limit, windowSizeMs } = config;
    const projected = this._projectWindowState(
      this.clients.get(apiKey),
      currentTimeMs,
      windowSizeMs
    );

    const elapsedMs = Math.max(0, currentTimeMs - projected.currentWindowStartMs);
    const weight = Math.max(0, Math.min(1, (windowSizeMs - elapsedMs) / windowSizeMs));
    const estimatedCount = Number(
      (projected.previousCount * weight + projected.currentCount).toFixed(6)
    );

    return {
      algorithm: 'sliding_window',
      apiKey,
      previousCount: projected.previousCount,
      currentCount: projected.currentCount,
      currentWindowStartMs: projected.currentWindowStartMs,
      elapsedMs,
      windowSizeMs,
      weight: Number(weight.toFixed(6)),
      estimatedCount,
      limit,
      remainingEstimated: Number(Math.max(0, limit - estimatedCount).toFixed(4)),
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
