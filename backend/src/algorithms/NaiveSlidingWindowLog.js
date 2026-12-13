/**
 * Naive Sliding Window Log (Baseline for Benchmarking)
 *
 * Stores every allowed request timestamp in an array and scans the history
 * on every incoming request to count how many requests occurred within the
 * preceding `windowSizeMs` interval: (timestampMs - windowSizeMs, timestampMs].
 *
 * Complexity:
 * - Time: O(N) per request (scans stored request history)
 * - Space: O(N) per client (retains timestamp log)
 *
 * Used strictly as an unoptimized baseline in benchmarks to show why O(1)
 * algorithms (Fixed Window, Sliding Window Counter, Token Bucket) outperform
 * naive history-scanning approaches under load.
 */
export class NaiveSlidingWindowLog {
  constructor() {
    /** @type {Map<string, number[]>} */
    this.logs = new Map();
  }

  /**
   * Evaluates and records a single incoming request by scanning request history.
   *
   * @param {string} apiKey
   * @param {number} timestampMs
   * @param {{ limit: number, windowSizeMs: number }} config
   */
  allowRequest(apiKey, timestampMs, config) {
    const { limit, windowSizeMs } = config;
    let history = this.logs.get(apiKey);
    if (!history) {
      history = [];
      this.logs.set(apiKey, history);
    }

    const windowStart = timestampMs - windowSizeMs;
    let activeCount = 0;

    // Deliberate linear scan over stored history to represent a naive baseline.
    for (let i = 0; i < history.length; i += 1) {
      if (history[i] > windowStart && history[i] <= timestampMs) {
        activeCount += 1;
      }
    }

    const allowed = activeCount < limit;
    if (allowed) {
      history.push(timestampMs);
      activeCount += 1;
    }

    return {
      allowed,
      algorithm: 'naive_sliding_log',
      apiKey,
      timestampMs,
      activeCount,
      limit,
    };
  }

  reset(apiKey) {
    if (apiKey) {
      this.logs.delete(apiKey);
    } else {
      this.logs.clear();
    }
  }
}
