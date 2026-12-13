import {
  FixedWindowCounter,
  SlidingWindowCounter,
  TokenBucket,
} from '../algorithms/index.js';
import {
  validatePositiveInt,
  validatePositiveNumber,
} from '../utils/validation.js';

/**
 * Computes the maximum number of allowed requests inside any rolling
 * window of length `windowSizeMs` (half-open interval [t, t + windowSizeMs)).
 * Assumes `allowedTimestamps` is sorted in non-decreasing order.
 */
export function computeMaxRollingWindow(allowedTimestamps, windowSizeMs) {
  let left = 0;
  let maxCount = 0;

  for (let right = 0; right < allowedTimestamps.length; right += 1) {
    while (allowedTimestamps[right] - allowedTimestamps[left] >= windowSizeMs) {
      left += 1;
    }
    const count = right - left + 1;
    if (count > maxCount) {
      maxCount = count;
    }
  }

  return maxCount;
}

/**
 * Generates and executes a boundary burst scenario against fresh, isolated
 * instances of all three rate-limiting algorithms.
 */
export class BoundaryDemoService {
  run({ limit = 5, windowSizeSeconds = 10, bucketCapacity, refillRatePerSecond } = {}) {
    const cleanLimit = validatePositiveInt(limit, 'limit', { min: 1, max: 100 });
    const cleanWindowSeconds = validatePositiveNumber(
      windowSizeSeconds,
      'windowSizeSeconds',
      { min: 1, max: 3600 }
    );
    const windowSizeMs = Math.round(cleanWindowSeconds * 1000);

    const cleanCapacity =
      bucketCapacity !== undefined
        ? validatePositiveInt(bucketCapacity, 'bucketCapacity', { min: 1, max: 100 })
        : cleanLimit;
    const cleanRefillRate =
      refillRatePerSecond !== undefined
        ? validatePositiveNumber(refillRatePerSecond, 'refillRatePerSecond', {
            min: 0,
            max: 1000,
            allowZero: true,
          })
        : Number((cleanLimit / cleanWindowSeconds).toFixed(4));

    // Generate `cleanLimit` requests just before boundary (last 10% of Window 0)
    // and `cleanLimit` requests just after boundary (first 10% of Window 1).
    const preSpanMs = Math.max(100, Math.round(windowSizeMs * 0.1));
    const postSpanMs = Math.max(100, Math.round(windowSizeMs * 0.1));

    const timestamps = [];
    for (let i = 0; i < cleanLimit; i += 1) {
      const offsetFromEnd = Math.round(((cleanLimit - i) / (cleanLimit + 1)) * preSpanMs);
      timestamps.push({
        timestampMs: windowSizeMs - offsetFromEnd,
        phase: 'before_boundary',
      });
    }
    for (let i = 0; i < cleanLimit; i += 1) {
      const offsetAfterStart = Math.round(((i + 1) / (cleanLimit + 1)) * postSpanMs);
      timestamps.push({
        timestampMs: windowSizeMs + offsetAfterStart,
        phase: 'after_boundary',
      });
    }

    const fixed = new FixedWindowCounter();
    const sliding = new SlidingWindowCounter();
    const token = new TokenBucket();

    const windowConfig = { limit: cleanLimit, windowSizeMs };
    const bucketConfig = { capacity: cleanCapacity, refillRatePerSecond: cleanRefillRate };
    const apiKey = 'BOUNDARY_CLIENT';

    const allowedTimestamps = {
      fixedWindow: [],
      slidingWindow: [],
      tokenBucket: [],
    };

    const requests = timestamps.map((item, idx) => {
      const fw = fixed.allowRequest(apiKey, item.timestampMs, windowConfig);
      const sw = sliding.allowRequest(apiKey, item.timestampMs, windowConfig);
      const tb = token.allowRequest(apiKey, item.timestampMs, bucketConfig);

      if (fw.allowed) allowedTimestamps.fixedWindow.push(item.timestampMs);
      if (sw.allowed) allowedTimestamps.slidingWindow.push(item.timestampMs);
      if (tb.allowed) allowedTimestamps.tokenBucket.push(item.timestampMs);

      return {
        index: idx + 1,
        requestId: `BD-${String(idx + 1).padStart(2, '0')}`,
        timestampMs: item.timestampMs,
        timestampSeconds: Number((item.timestampMs / 1000).toFixed(3)),
        phase: item.phase,
        results: {
          fixedWindow: fw,
          slidingWindow: sw,
          tokenBucket: tb,
        },
      };
    });

    const summarize = (key) => {
      const allowed = allowedTimestamps[key].length;
      const blocked = requests.length - allowed;
      const maxRollingWindowAllowed = computeMaxRollingWindow(
        allowedTimestamps[key],
        windowSizeMs
      );
      return {
        received: requests.length,
        allowed,
        blocked,
        maxRollingWindowAllowed,
        excessOverLimit: Math.max(0, maxRollingWindowAllowed - cleanLimit),
        burstMultiplier: Number((maxRollingWindowAllowed / cleanLimit).toFixed(2)),
      };
    };

    return {
      config: {
        limit: cleanLimit,
        windowSizeSeconds: cleanWindowSeconds,
        windowSizeMs,
        bucketCapacity: cleanCapacity,
        refillRatePerSecond: cleanRefillRate,
      },
      boundaryTimestampMs: windowSizeMs,
      boundaryTimestampSeconds: cleanWindowSeconds,
      rollingSpanMs:
        timestamps[timestamps.length - 1].timestampMs - timestamps[0].timestampMs,
      requests,
      summary: {
        fixedWindow: summarize('fixedWindow'),
        slidingWindow: summarize('slidingWindow'),
        tokenBucket: summarize('tokenBucket'),
      },
    };
  }
}

export const boundaryDemoService = new BoundaryDemoService();
