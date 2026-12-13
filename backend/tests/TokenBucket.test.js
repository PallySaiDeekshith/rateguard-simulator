import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { TokenBucket } from '../src/algorithms/TokenBucket.js';

describe('TokenBucket', () => {
  const config = { capacity: 5, refillRatePerSecond: 0.5 }; // 1 token every 2 seconds

  it('starts full, allows burst up to capacity, and blocks when empty', () => {
    const limiter = new TokenBucket();

    for (let i = 0; i < 5; i += 1) {
      const res = limiter.allowRequest('CLIENT_A', 0, config);
      assert.equal(res.allowed, true);
      assert.equal(res.availableTokens, 5 - (i + 1));
    }

    const blocked = limiter.allowRequest('CLIENT_A', 0, config);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.availableTokens, 0);
  });

  it('refills tokens continuously based on elapsed time and respects fractional tokens', () => {
    const limiter = new TokenBucket();

    // Drain all 5 tokens at t = 0
    for (let i = 0; i < 5; i += 1) {
      limiter.allowRequest('CLIENT_A', 0, config);
    }

    // After 1 second at 0.5 tokens/sec => 0.5 tokens (< 1), still blocked
    const atOneSec = limiter.allowRequest('CLIENT_A', 1000, config);
    assert.equal(atOneSec.allowed, false);
    assert.equal(atOneSec.availableTokens, 0.5);

    // After 1 more second (t = 2000) => 0.5 + 0.5 = 1.0 token, allowed!
    const atTwoSec = limiter.allowRequest('CLIENT_A', 2000, config);
    assert.equal(atTwoSec.allowed, true);
    assert.equal(atTwoSec.availableTokens, 0);
  });

  it('never exceeds bucket capacity even after a large time jump', () => {
    const limiter = new TokenBucket();

    // Consume 3 tokens at t = 0 (2 remaining)
    for (let i = 0; i < 3; i += 1) {
      limiter.allowRequest('CLIENT_A', 0, config);
    }

    // Jump forward 1 hour
    const afterJump = limiter.allowRequest('CLIENT_A', 3_600_000, config);
    assert.equal(afterJump.allowed, true);
    // Should cap at 5 before consuming 1 -> 4 remaining
    assert.equal(afterJump.tokensBeforeRequest, 5);
    assert.equal(afterJump.availableTokens, 4);
  });

  it('maintains independent buckets per API key and handles zero refill rate edge case', () => {
    const limiter = new TokenBucket();

    for (let i = 0; i < 5; i += 1) {
      limiter.allowRequest('CLIENT_A', 0, { capacity: 5, refillRatePerSecond: 0 });
    }
    assert.equal(
      limiter.allowRequest('CLIENT_A', 60_000, { capacity: 5, refillRatePerSecond: 0 }).allowed,
      false
    );

    const clientB = limiter.allowRequest('CLIENT_B', 60_000, config);
    assert.equal(clientB.allowed, true);
    assert.equal(clientB.availableTokens, 4);
  });
});
