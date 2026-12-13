import { benchmarkService } from './services/BenchmarkService.js';

const totalRequests = Number(process.argv[2]) || 2000;
const limit = Number(process.argv[3]) || 10;
const windowSizeSeconds = Number(process.argv[4]) || 10;

const report = benchmarkService.run({ totalRequests, limit, windowSizeSeconds });

console.log('\nRateGuard Benchmark Report');
console.log(`Executed At: ${report.executedAt}`);
console.log(
  `Dataset: ${report.config.totalRequests} boundary-clustered requests | Limit: ${report.config.limit} req / ${report.config.windowSizeSeconds}s`
);
console.log(`Note: ${report.disclaimer}\n`);

console.table(
  report.results.map((r) => ({
    Algorithm: r.name,
    Allowed: r.requestsAllowed,
    Blocked: r.requestsBlocked,
    'Max Rolling': r.maxRollingWindowAllowed,
    'Burst Excess': r.boundaryBurstExcess,
    'Total Time (ms)': r.totalExecutionTimeMs,
    'Avg/Req (us)': r.avgProcessingTimeUs,
  }))
);
