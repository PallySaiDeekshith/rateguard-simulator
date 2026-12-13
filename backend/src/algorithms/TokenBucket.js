/**
 * Token Bucket Rate Limiter
 *
 * Maintains a bucket of tokens per API key.
 * - Starts full at `capacity` tokens.
 * - Refills continuously based on elapsed time * `refillRatePerSecond`.
 * - Never exceeds `capacity`.
 * - Each allowed request consumes 1 token.
 * - Allows controlled bursts up to `capacity` while enforcing a steady average rate.
 *
 * Complexity:
 * - Time: O(1) per request
 * - Space: O(1) per client (API key)
 */
export class TokenBucket {
  constructor() {
    /** @type {Map<string, { tokens: number, lastRefillMs: number }>} */
    this.clients = new Map();
  }

  /**
   * Computes refilled token count at `timestampMs` without mutating stored state.
   */
  _projectTokens(existing, timestampMs, config) {
    const { capacity, refillRatePerSecond } = config;

    if (!existing) {
      return {
        tokens: capacity,
        lastRefillMs: timestampMs,
        addedTokens: 0,
      };
    }

    const elapsedMs = Math.max(0, timestampMs - existing.lastRefillMs);
    const addedTokens = (elapsedMs / 1000) * refillRatePerSecond;
    // Clamp to capacity so bucket never overflows even after very large time jumps,
    // or if the user lowers capacity mid-simulation.
    const tokens = Math.min(capacity, existing.tokens + addedTokens);

    return {
      tokens,
      lastRefillMs: timestampMs,
      addedTokens,
    };
  }

  /**
   * Evaluates and records a single incoming request for `apiKey` at `timestampMs`.
   *
   * @param {string} apiKey
   * @param {number} timestampMs
   * @param {{ capacity: number, refillRatePerSecond: number }} config
   */
  allowRequest(apiKey, timestampMs, config) {
    const { capacity, refillRatePerSecond } = config;
    const projected = this._projectTokens(
      this.clients.get(apiKey),
      timestampMs,
      config
    );

    const tokensBeforeRequest = projected.tokens;
    const allowed = tokensBeforeRequest >= 1;

    const remainingTokens = allowed ? tokensBeforeRequest - 1 : tokensBeforeRequest;

    this.clients.set(apiKey, {
      tokens: remainingTokens,
      lastRefillMs: timestampMs,
    });

    const msUntilNextToken =
      remainingTokens >= 1 || refillRatePerSecond <= 0
        ? 0
        : Math.ceil(((1 - remainingTokens) / refillRatePerSecond) * 1000);

    return {
      allowed,
      algorithm: 'token_bucket',
      apiKey,
      timestampMs,
      tokensBeforeRequest: Math.round(tokensBeforeRequest * 1e4) / 1e4,
      availableTokens: Math.round(remainingTokens * 1e4) / 1e4,
      capacity,
      refillRatePerSecond,
      msUntilNextToken,
    };
  }

  /**
   * Returns the projected bucket state at `currentTimeMs` without consuming a token.
   */
  getState(apiKey, currentTimeMs, config) {
    const { capacity, refillRatePerSecond } = config;
    const projected = this._projectTokens(
      this.clients.get(apiKey),
      currentTimeMs,
      config
    );

    const msUntilNextToken =
      projected.tokens >= 1 || refillRatePerSecond <= 0
        ? 0
        : Math.ceil(((1 - projected.tokens) / refillRatePerSecond) * 1000);

    return {
      algorithm: 'token_bucket',
      apiKey,
      availableTokens: Number(projected.tokens.toFixed(4)),
      capacity,
      refillRatePerSecond,
      lastRefillMs: projected.lastRefillMs,
      msUntilNextToken,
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
