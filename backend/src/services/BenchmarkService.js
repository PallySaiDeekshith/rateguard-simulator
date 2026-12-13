import {
  FixedWindowCounter,
  SlidingWindowCounter,
  TokenBucket,
  NaiveSlidingWindowLog,
} from '../algorithms/index.js';
import {
  validatePositiveInt,
  validatePositiveNumber,
} from '../utils/validation.js';
import { computeMaxRollingWindow } from './BoundaryDemoService.js';

/**
 * Generates a deterministic dataset of `totalRequests` timestamps deliberately
 * clustered around fixed-window boundaries so boundary burst behavior and
 * throughput can be measured fairly across all algorithms.
 */
export function generateBoundaryClusteredDataset({
  totalRequests = 2000,
  windowSizeMs = 10_000,
  requestsPerBoundaryCluster = 20,
}) {
  const timestamps = [];
  const halfCluster = Math.floor(requestsPerBoundaryCluster / 2);
  let boundaryIndex = 1;

  while (timestamps.length < totalRequests) {
    const boundaryMs = boundaryIndex * windowSizeMs;

    // Cluster right before the window boundary (last 500ms of previous window)
    for (let i = 0; i < halfCluster && timestamps.length < totalRequests; i += 1) {
      const offset = halfCluster - i;
      timestamps.push(Math.max(0, boundaryMs - offset * 25));
    }

    // Cluster right after the window boundary (first 500ms of next window)
    for (
      let i = 0;
      i < requestsPerBoundaryCluster - halfCluster && timestamps.length < totalRequests;
      i += 1
    ) {
      timestamps.push(boundaryMs + i * 25);
    }

    boundaryIndex += 1;
  }

  return timestamps;
}

/**
 * Benchmarks Fixed Window Counter, Sliding Window Counter, Token Bucket,
 * and a Naive Sliding Window Log baseline on the exact same request stream.
 */
export class BenchmarkService {
  run({
    totalRequests = 2000,
    limit = 10,
    windowSizeSeconds = 10,
    bucketCapacity,
    refillRatePerSecond,
  } = {}) {
    const cleanTotal = validatePositiveInt(totalRequests, 'totalRequests', {
      min: 1000,
      max: 25_000,
    });
    const cleanLimit = validatePositiveInt(limit, 'limit', { min: 1, max: 1000 });
    const cleanWindowSeconds = validatePositiveNumber(
      windowSizeSeconds,
      'windowSizeSeconds',
      { min: 1, max: 3600 }
    );
    const windowSizeMs = Math.round(cleanWindowSeconds * 1000);

    const cleanCapacity =
      bucketCapacity !== undefined
        ? validatePositiveInt(bucketCapacity, 'bucketCapacity', { min: 1, max: 1000 })
        : cleanLimit;
    const cleanRefillRate =
      refillRatePerSecond !== undefined
        ? validatePositiveNumber(refillRatePerSecond, 'refillRatePerSecond', {
            min: 0,
            max: 5000,
            allowZero: true,
          })
        : Number((cleanLimit / cleanWindowSeconds).toFixed(4));

    const dataset = generateBoundaryClusteredDataset({
      totalRequests: cleanTotal,
      windowSizeMs,
      requestsPerBoundaryCluster: Math.max(cleanLimit * 2, 16),
    });

    const windowConfig = { limit: cleanLimit, windowSizeMs };
    const bucketConfig = {
      capacity: cleanCapacity,
      refillRatePerSecond: cleanRefillRate,
    };

    const candidates = [
      {
        id: 'fixedWindow',
        name: 'Fixed Window Counter',
        complexity: 'O(1) time / O(1) space',
        instance: new FixedWindowCounter(),
        config: windowConfig,
      },
      {
        id: 'slidingWindow',
        name: 'Sliding Window Counter',
        complexity: 'O(1) time / O(1) space',
        instance: new SlidingWindowCounter(),
        config: windowConfig,
      },
      {
        id: 'tokenBucket',
        name: 'Token Bucket',
        complexity: 'O(1) time / O(1) space',
        instance: new TokenBucket(),
        config: bucketConfig,
      },
      {
        id: 'naiveBaseline',
        name: 'Naive Window Log (Baseline)',
        complexity: 'O(N) time / O(N) space',
        instance: new NaiveSlidingWindowLog(),
        config: windowConfig,
      },
    ];

    const results = candidates.map((candidate) => {
      const allowedTimestamps = [];
      let allowedCount = 0;
      let blockedCount = 0;
      const apiKey = 'BENCHMARK_CLIENT';

      const startNs = process.hrtime.bigint();
      for (let i = 0; i < dataset.length; i += 1) {
        const decision = candidate.instance.allowRequest(
          apiKey,
          dataset[i],
          candidate.config
        );
        if (decision.allowed) {
          allowedCount += 1;
          allowedTimestamps.push(dataset[i]);
        } else {
          blockedCount += 1;
        }
      }
      const endNs = process.hrtime.bigint();

      const totalExecutionTimeMs = Number(endNs - startNs) / 1_000_000;
      const avgProcessingTimeUs = (totalExecutionTimeMs * 1000) / dataset.length;
      const maxRollingWindowAllowed = computeMaxRollingWindow(
        allowedTimestamps,
        windowSizeMs
      );
      const boundaryBurstExcess = Math.max(0, maxRollingWindowAllowed - cleanLimit);

      return {
        id: candidate.id,
        name: candidate.name,
        complexity: candidate.complexity,
        totalRequests: dataset.length,
        requestsAllowed: allowedCount,
        requestsBlocked: blockedCount,
        allowancePercent: Number(((allowedCount / dataset.length) * 100).toFixed(2)),
        totalExecutionTimeMs: Number(totalExecutionTimeMs.toFixed(4)),
        avgProcessingTimeMs: Number((totalExecutionTimeMs / dataset.length).toFixed(6)),
        avgProcessingTimeUs: Number(avgProcessingTimeUs.toFixed(4)),
        maxRollingWindowAllowed,
        boundaryBurstExcess,
      };
    });

    return {
      executedAt: new Date().toISOString(),
      disclaimer:
        'Microbenchmark timings vary based on CPU speed, Node.js V8 JIT warmup, and background OS load.',
      config: {
        totalRequests: cleanTotal,
        limit: cleanLimit,
        windowSizeSeconds: cleanWindowSeconds,
        windowSizeMs,
        bucketCapacity: cleanCapacity,
        refillRatePerSecond: cleanRefillRate,
      },
      datasetSummary: {
        totalRequests: dataset.length,
        firstTimestampMs: dataset[0],
        lastTimestampMs: dataset[dataset.length - 1],
        clusterPattern: 'Boundary-clustered (requests grouped just before & after each fixed window boundary)',
      },
      results,
    };
  }
}

export const benchmarkService = new BenchmarkService();
