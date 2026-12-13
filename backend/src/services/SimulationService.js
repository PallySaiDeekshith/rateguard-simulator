import {
  FixedWindowCounter,
  SlidingWindowCounter,
  TokenBucket,
} from '../algorithms/index.js';
import {
  validateApiKey,
  validatePositiveInt,
  validatePositiveNumber,
  validateSimulationConfig,
} from '../utils/validation.js';

const DEFAULT_CONFIG = {
  limit: 5,
  windowSizeSeconds: 10,
  bucketCapacity: 5,
  refillRatePerSecond: 0.5,
};

function createEmptyStats() {
  return {
    totalRequests: 0,
    byAlgorithm: {
      fixedWindow: { allowed: 0, blocked: 0 },
      slidingWindow: { allowed: 0, blocked: 0 },
      tokenBucket: { allowed: 0, blocked: 0 },
    },
  };
}

/**
 * Manages the interactive Manual Simulator state.
 * Keeps independent rate-limiter instances for each algorithm and isolates
 * its state completely from the benchmark and boundary-demo modules.
 */
export class SimulationService {
  constructor() {
    this.fixedWindow = new FixedWindowCounter();
    this.slidingWindow = new SlidingWindowCounter();
    this.tokenBucket = new TokenBucket();

    this.currentTimeMs = 0;
    this.requestCounter = 0;
    this.config = { ...DEFAULT_CONFIG };
    this.knownApiKeys = new Set(['CLIENT_A', 'CLIENT_B', 'CLIENT_C']);
    this.history = [];
    this.stats = createEmptyStats();
  }

  _toAlgoConfigs(config) {
    return {
      windowConfig: {
        limit: config.limit,
        windowSizeMs: Math.round(config.windowSizeSeconds * 1000),
      },
      bucketConfig: {
        capacity: config.bucketCapacity,
        refillRatePerSecond: config.refillRatePerSecond,
      },
    };
  }

  getAlgorithmStates(apiKey = 'CLIENT_A', overrideConfig) {
    const cleanKey = validateApiKey(apiKey);
    const activeConfig = overrideConfig
      ? validateSimulationConfig(overrideConfig, this.config)
      : this.config;
    const { windowConfig, bucketConfig } = this._toAlgoConfigs(activeConfig);

    return {
      apiKey: cleanKey,
      fixedWindow: this.fixedWindow.getState(cleanKey, this.currentTimeMs, windowConfig),
      slidingWindow: this.slidingWindow.getState(cleanKey, this.currentTimeMs, windowConfig),
      tokenBucket: this.tokenBucket.getState(cleanKey, this.currentTimeMs, bucketConfig),
    };
  }

  getFullState(apiKey = 'CLIENT_A') {
    const cleanKey = validateApiKey(apiKey);
    this.knownApiKeys.add(cleanKey);

    return {
      currentTimeMs: this.currentTimeMs,
      config: this.config,
      apiKeys: Array.from(this.knownApiKeys),
      states: this.getAlgorithmStates(cleanKey),
      stats: this.stats,
      history: this.history,
    };
  }

  updateConfig(rawConfig) {
    this.config = validateSimulationConfig(rawConfig, this.config);
    return this.config;
  }

  processRequest({ apiKey = 'CLIENT_A', config } = {}) {
    const cleanKey = validateApiKey(apiKey);
    this.knownApiKeys.add(cleanKey);

    if (config) {
      this.config = validateSimulationConfig(config, this.config);
    }

    const { windowConfig, bucketConfig } = this._toAlgoConfigs(this.config);
    const timestampMs = this.currentTimeMs;

    // All three algorithms evaluate the exact same API key and timestamp independently.
    const fixedResult = this.fixedWindow.allowRequest(cleanKey, timestampMs, windowConfig);
    const slidingResult = this.slidingWindow.allowRequest(cleanKey, timestampMs, windowConfig);
    const tokenResult = this.tokenBucket.allowRequest(cleanKey, timestampMs, bucketConfig);

    this.requestCounter += 1;
    const requestId = `REQ-${String(this.requestCounter).padStart(4, '0')}`;

    const record = {
      requestId,
      apiKey: cleanKey,
      timestampMs,
      configSnapshot: { ...this.config },
      results: {
        fixedWindow: fixedResult,
        slidingWindow: slidingResult,
        tokenBucket: tokenResult,
      },
    };

    this.stats.totalRequests += 1;
    this.stats.byAlgorithm.fixedWindow[fixedResult.allowed ? 'allowed' : 'blocked'] += 1;
    this.stats.byAlgorithm.slidingWindow[slidingResult.allowed ? 'allowed' : 'blocked'] += 1;
    this.stats.byAlgorithm.tokenBucket[tokenResult.allowed ? 'allowed' : 'blocked'] += 1;

    this.history.push(record);

    return {
      request: record,
      currentTimeMs: this.currentTimeMs,
      config: this.config,
      apiKeys: Array.from(this.knownApiKeys),
      states: this.getAlgorithmStates(cleanKey),
      stats: this.stats,
      history: this.history,
    };
  }

  processBatch({ apiKey = 'CLIENT_A', count = 5, intervalMs = 0, config } = {}) {
    const cleanKey = validateApiKey(apiKey);
    const cleanCount = validatePositiveInt(count, 'count', { min: 1, max: 200 });
    const cleanIntervalMs = validatePositiveNumber(intervalMs, 'intervalMs', {
      min: 0,
      max: 60_000,
      allowZero: true,
    });

    if (config) {
      this.config = validateSimulationConfig(config, this.config);
    }

    const batchResults = [];
    for (let i = 0; i < cleanCount; i += 1) {
      if (i > 0 && cleanIntervalMs > 0) {
        this.currentTimeMs += cleanIntervalMs;
      }
      const outcome = this.processRequest({ apiKey: cleanKey });
      batchResults.push(outcome.request);
    }

    return {
      batchCount: cleanCount,
      batchResults,
      latestRequest: batchResults[batchResults.length - 1],
      currentTimeMs: this.currentTimeMs,
      config: this.config,
      apiKeys: Array.from(this.knownApiKeys),
      states: this.getAlgorithmStates(cleanKey),
      stats: this.stats,
      history: this.history,
    };
  }

  advanceTime({ deltaMs, deltaSeconds, apiKey = 'CLIENT_A' } = {}) {
    const cleanKey = validateApiKey(apiKey);
    const resolvedDeltaMs =
      deltaMs !== undefined
        ? validatePositiveNumber(deltaMs, 'deltaMs', { min: 1, max: 86_400_000 })
        : validatePositiveNumber(deltaSeconds, 'deltaSeconds', {
            min: 0.1,
            max: 86_400,
          }) * 1000;

    this.currentTimeMs = Math.round(this.currentTimeMs + resolvedDeltaMs);

    return {
      advancedByMs: Math.round(resolvedDeltaMs),
      currentTimeMs: this.currentTimeMs,
      config: this.config,
      apiKeys: Array.from(this.knownApiKeys),
      states: this.getAlgorithmStates(cleanKey),
      stats: this.stats,
      history: this.history,
    };
  }

  reset({ config, apiKey = 'CLIENT_A' } = {}) {
    const cleanKey = validateApiKey(apiKey);
    this.fixedWindow.reset();
    this.slidingWindow.reset();
    this.tokenBucket.reset();

    this.currentTimeMs = 0;
    this.requestCounter = 0;
    this.history = [];
    this.stats = createEmptyStats();

    if (config) {
      this.config = validateSimulationConfig(config, DEFAULT_CONFIG);
    }

    return this.getFullState(cleanKey);
  }
}

export const simulationService = new SimulationService();
