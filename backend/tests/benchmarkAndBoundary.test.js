import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { simulationService } from '../src/services/SimulationService.js';
import { boundaryDemoService } from '../src/services/BoundaryDemoService.js';
import { benchmarkService } from '../src/services/BenchmarkService.js';

describe('Boundary Burst Demo and Benchmark Services & APIs', () => {
  let server;
  let baseUrl;

  before(async () => {
    simulationService.reset();
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('BoundaryDemoService proves Fixed Window allows 2x limit across boundary while others curb burst', () => {
    const result = boundaryDemoService.run({ limit: 5, windowSizeSeconds: 10 });

    assert.equal(result.requests.length, 10);
    assert.equal(result.summary.fixedWindow.allowed, 10);
    assert.equal(result.summary.fixedWindow.maxRollingWindowAllowed, 10);
    assert.equal(result.summary.fixedWindow.burstMultiplier, 2);

    assert.ok(result.summary.slidingWindow.maxRollingWindowAllowed < 10);
    assert.ok(result.summary.tokenBucket.maxRollingWindowAllowed < 10);
  });

  it('BenchmarkService runs >= 1000 boundary-clustered requests across all 4 implementations', () => {
    const result = benchmarkService.run({
      totalRequests: 1500,
      limit: 10,
      windowSizeSeconds: 10,
    });

    assert.equal(result.datasetSummary.totalRequests, 1500);
    assert.equal(result.results.length, 4);

    const fixed = result.results.find((r) => r.id === 'fixedWindow');
    const sliding = result.results.find((r) => r.id === 'slidingWindow');
    const token = result.results.find((r) => r.id === 'tokenBucket');
    const naive = result.results.find((r) => r.id === 'naiveBaseline');

    assert.ok(fixed && sliding && token && naive);
    assert.equal(fixed.requestsAllowed + fixed.requestsBlocked, 1500);
    assert.equal(fixed.maxRollingWindowAllowed, 20); // 2 * limit across boundary
    assert.equal(fixed.boundaryBurstExcess, 10);
    assert.ok(naive.maxRollingWindowAllowed <= 10);
    assert.ok(fixed.totalExecutionTimeMs >= 0);
  });

  it('POST /api/boundary-demo/run and /api/benchmark/run work via HTTP without polluting manual simulator state', async () => {
    simulationService.reset();
    const beforeState = simulationService.getFullState('CLIENT_A');
    assert.equal(beforeState.stats.totalRequests, 0);

    const bdRes = await fetch(`${baseUrl}/api/boundary-demo/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ limit: 4, windowSizeSeconds: 8 }),
    });
    assert.equal(bdRes.status, 200);
    const bdBody = await bdRes.json();
    assert.equal(bdBody.summary.fixedWindow.allowed, 8);

    const benchRes = await fetch(`${baseUrl}/api/benchmark/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ totalRequests: 1000, limit: 5, windowSizeSeconds: 10 }),
    });
    assert.equal(benchRes.status, 200);
    const benchBody = await benchRes.json();
    assert.equal(benchBody.results.length, 4);

    const badBench = await fetch(`${baseUrl}/api/benchmark/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ totalRequests: 100 }),
    });
    assert.equal(badBench.status, 400);

    // Manual simulator state remains completely untouched
    const afterState = simulationService.getFullState('CLIENT_A');
    assert.equal(afterState.stats.totalRequests, 0);
    assert.equal(afterState.currentTimeMs, 0);
  });
});
