import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FixedWindowCounter } from '../src/algorithms/FixedWindowCounter.js';

describe('FixedWindowCounter', () => {
  const config = { limit: 5, windowSizeMs: 10_000 };

  it('allows up to limit requests within a window and blocks subsequent ones', () => {
    const limiter = new FixedWindowCounter();

    for (let i = 0; i < 5; i += 1) {
      const res = limiter.allowRequest('CLIENT_A', 1000 + i * 100, config);
      assert.equal(res.allowed, true);
      assert.equal(res.currentCount, i + 1);
      assert.equal(res.remaining, 5 - (i + 1));
    }

    const blocked = limiter.allowRequest('CLIENT_A', 2000, config);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.currentCount, 5);
    assert.equal(blocked.remaining, 0);
  });

  it('resets counter at the exact window boundary', () => {
    const limiter = new FixedWindowCounter();

    for (let i = 0; i < 5; i += 1) {
      limiter.allowRequest('CLIENT_A', 9000 + i * 10, config);
    }

    // 9999ms is still in window [0, 10000)
    const stillBlocked = limiter.allowRequest('CLIENT_A', 9999, config);
    assert.equal(stillBlocked.allowed, false);

    // 10000ms starts window [10000, 20000)
    const boundaryAllowed = limiter.allowRequest('CLIENT_A', 10_000, config);
    assert.equal(boundaryAllowed.allowed, true);
    assert.equal(boundaryAllowed.currentCount, 1);
    assert.equal(boundaryAllowed.windowStartMs, 10_000);
  });

  it('demonstrates the 2x boundary burst problem across adjacent windows', () => {
    const limiter = new FixedWindowCounter();
    let allowedInRollingWindow = 0;

    // 5 requests at t = 9.0s..9.8s (end of window 0)
    for (let i = 0; i < 5; i += 1) {
      if (limiter.allowRequest('CLIENT_A', 9000 + i * 200, config).allowed) {
        allowedInRollingWindow += 1;
      }
    }

    // 5 requests at t = 10.1s..10.9s (start of window 1, still within 2 seconds of first request!)
    for (let i = 0; i < 5; i += 1) {
      if (limiter.allowRequest('CLIENT_A', 10_100 + i * 200, config).allowed) {
        allowedInRollingWindow += 1;
      }
    }

    assert.equal(allowedInRollingWindow, 10); // 2 * limit!
  });

  it('maintains independent states per API key', () => {
    const limiter = new FixedWindowCounter();

    for (let i = 0; i < 5; i += 1) {
      limiter.allowRequest('CLIENT_A', 500, config);
    }
    assert.equal(limiter.allowRequest('CLIENT_A', 600, config).allowed, false);

    const clientB = limiter.allowRequest('CLIENT_B', 600, config);
    assert.equal(clientB.allowed, true);
    assert.equal(clientB.currentCount, 1);
  });

  it('handles large time jumps and resets cleanly', () => {
    const limiter = new FixedWindowCounter();
    for (let i = 0; i < 5; i += 1) {
      limiter.allowRequest('CLIENT_A', 1000, config);
    }

    const jumped = limiter.allowRequest('CLIENT_A', 85_000, config);
    assert.equal(jumped.allowed, true);
    assert.equal(jumped.currentCount, 1);
    assert.equal(jumped.windowStartMs, 80_000);

    limiter.reset();
    const afterReset = limiter.getState('CLIENT_A', 85_000, config);
    assert.equal(afterReset.currentCount, 0);
  });
});
