import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { simulationService } from '../src/services/SimulationService.js';

describe('RateGuard Simulation REST API', () => {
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

  it('GET /api/health returns healthy status', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'RateGuard API');
  });

  it('GET /api/simulate/state returns initial simulation state', async () => {
    const res = await fetch(`${baseUrl}/api/simulate/state?apiKey=CLIENT_A`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.currentTimeMs, 0);
    assert.equal(body.stats.totalRequests, 0);
    assert.equal(body.states.fixedWindow.limit, 5);
  });

  it('POST /api/simulate/request and /batch evaluate all three algorithms and track history', async () => {
    await fetch(`${baseUrl}/api/simulate/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        config: { limit: 3, windowSizeSeconds: 10, bucketCapacity: 3, refillRatePerSecond: 1 },
      }),
    });

    const singleRes = await fetch(`${baseUrl}/api/simulate/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: 'CLIENT_A' }),
    });
    assert.equal(singleRes.status, 200);
    const singleBody = await singleRes.json();
    assert.equal(singleBody.request.requestId, 'REQ-0001');
    assert.equal(singleBody.request.results.fixedWindow.allowed, true);
    assert.equal(singleBody.request.results.slidingWindow.allowed, true);
    assert.equal(singleBody.request.results.tokenBucket.allowed, true);

    // Send 4 more requests at t=0 -> 2 allowed, 2 blocked for all 3 algorithms
    const batchRes = await fetch(`${baseUrl}/api/simulate/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: 'CLIENT_A', count: 4 }),
    });
    assert.equal(batchRes.status, 200);
    const batchBody = await batchRes.json();
    assert.equal(batchBody.stats.totalRequests, 5);
    assert.equal(batchBody.stats.byAlgorithm.fixedWindow.allowed, 3);
    assert.equal(batchBody.stats.byAlgorithm.fixedWindow.blocked, 2);
  });

  it('POST /api/simulate/advance-time advances clock and refills token bucket', async () => {
    const advRes = await fetch(`${baseUrl}/api/simulate/advance-time`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deltaSeconds: 2, apiKey: 'CLIENT_A' }),
    });
    assert.equal(advRes.status, 200);
    const advBody = await advRes.json();
    assert.equal(advBody.currentTimeMs, 2000);
    assert.equal(advBody.states.tokenBucket.availableTokens, 2);

    // Next request is allowed by Token Bucket (2 tokens available) but blocked by Fixed Window (still in [0, 10s))
    const reqRes = await fetch(`${baseUrl}/api/simulate/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: 'CLIENT_A' }),
    });
    const reqBody = await reqRes.json();
    assert.equal(reqBody.request.results.tokenBucket.allowed, true);
    assert.equal(reqBody.request.results.fixedWindow.allowed, false);
  });

  it('validates invalid configs and returns 400 with meaningful error messages', async () => {
    const res = await fetch(`${baseUrl}/api/simulate/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: 'BAD KEY WITH SPACES!' }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error, /apiKey/);

    const badLimit = await fetch(`${baseUrl}/api/simulate/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: 'CLIENT_A', config: { limit: -5 } }),
    });
    assert.equal(badLimit.status, 400);
    const badLimitBody = await badLimit.json();
    assert.match(badLimitBody.error, /limit/);
  });

  it('supports custom API keys independently and PUT /api/simulate/config', async () => {
    await fetch(`${baseUrl}/api/simulate/reset`, { method: 'POST' });

    const cfgRes = await fetch(`${baseUrl}/api/simulate/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey: 'CUSTOM_DEV',
        config: { limit: 2, windowSizeSeconds: 5, bucketCapacity: 2, refillRatePerSecond: 1 },
      }),
    });
    assert.equal(cfgRes.status, 200);
    const cfgBody = await cfgRes.json();
    assert.equal(cfgBody.config.limit, 2);
    assert.ok(cfgBody.apiKeys.includes('CUSTOM_DEV'));

    // Send 3 requests to CUSTOM_DEV -> 2 allowed, 1 blocked
    const batchRes = await fetch(`${baseUrl}/api/simulate/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: 'CUSTOM_DEV', count: 3 }),
    });
    const batchBody = await batchRes.json();
    assert.equal(batchBody.stats.byAlgorithm.fixedWindow.allowed, 2);
    assert.equal(batchBody.stats.byAlgorithm.fixedWindow.blocked, 1);

    // CLIENT_A remains completely unaffected
    const clientAState = await fetch(`${baseUrl}/api/simulate/state?apiKey=CLIENT_A`);
    const clientABody = await clientAState.json();
    assert.equal(clientABody.states.fixedWindow.currentCount, 0);
    assert.equal(clientABody.states.tokenBucket.availableTokens, 2);
  });
});
