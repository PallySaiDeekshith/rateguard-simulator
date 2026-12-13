import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SlidingWindowCounter } from '../src/algorithms/SlidingWindowCounter.js';

describe('SlidingWindowCounter', () => {
  const config = { limit: 5, windowSizeMs: 10_000 };

  it('calculates weighted request count accurately across windows', () => {
    const limiter = new SlidingWindowCounter();

    // Fill previous window [0, 10000) with 5 requests
    for (let i = 0; i < 5; i += 1) {
      const res = limiter.allowRequest('CLIENT_A', 1000 + i * 100, config);
      assert.equal(res.allowed, true);
    }

    // At t = 10000 (0% elapsed in window 1): weight = 1.0 -> estimated = 5 * 1.0 + 0 = 5 >= 5 -> blocked
    const atBoundary = limiter.allowRequest('CLIENT_A', 10_000, config);
    assert.equal(atBoundary.allowed, false);
    assert.equal(atBoundary.previousCount, 5);
    assert.equal(atBoundary.weight, 1);
    assert.equal(atBoundary.estimatedCountBefore, 5);

    // At t = 14000 (40% elapsed in window 1): weight = 0.6 -> estimated = 5 * 0.6 + 0 = 3 < 5 -> allowed
    const midWindow = limiter.allowRequest('CLIENT_A', 14_000, config);
    assert.equal(midWindow.allowed, true);
    assert.equal(midWindow.weight, 0.6);
    assert.equal(midWindow.estimatedCountBefore, 3);
    assert.equal(midWindow.currentCount, 1);
    assert.equal(midWindow.estimatedCount, 4);
  });

  it('mitigates the boundary burst problem compared to Fixed Window', () => {
    const limiter = new SlidingWindowCounter();
    let allowedTotal = 0;

    // 5 requests near end of window 0
    for (let i = 0; i < 5; i += 1) {
      if (limiter.allowRequest('CLIENT_A', 9000 + i * 200, config).allowed) {
        allowedTotal += 1;
      }
    }

    // 5 requests right after boundary in window 1 (10.1s..10.9s)
    for (let i = 0; i < 5; i += 1) {
      if (limiter.allowRequest('CLIENT_A', 10_100 + i * 200, config).allowed) {
        allowedTotal += 1;
      }
    }

    // At 10.1s, weight = 0.99, est = 4.95 < 5 -> 1st allowed (currentCount becomes 1).
    // At 10.3s, weight = 0.97, est = 5*0.97 + 1 = 5.85 >= 5 -> blocked.
    // Remaining requests blocked -> 6 total instead of 10.
    assert.equal(allowedTotal, 6);
  });

  it('clears previousCount after a large time jump of 2+ windows', () => {
    const limiter = new SlidingWindowCounter();

    for (let i = 0; i < 5; i += 1) {
      limiter.allowRequest('CLIENT_A', 2000, config);
    }

    // Jump to window 3 [30000, 40000): window 2 had 0 requests
    const res = limiter.allowRequest('CLIENT_A', 30_500, config);
    assert.equal(res.allowed, true);
    assert.equal(res.previousCount, 0);
    assert.equal(res.currentCount, 1);
    assert.equal(res.estimatedCount, 1);
  });

  it('isolates state per API key and supports reset', () => {
    const limiter = new SlidingWindowCounter();
    for (let i = 0; i < 5; i += 1) {
      limiter.allowRequest('CLIENT_A', 500, config);
    }
    assert.equal(limiter.allowRequest('CLIENT_A', 600, config).allowed, false);
    assert.equal(limiter.allowRequest('CLIENT_B', 600, config).allowed, true);

    limiter.reset('CLIENT_A');
    assert.equal(limiter.allowRequest('CLIENT_A', 600, config).allowed, true);
  });
});
