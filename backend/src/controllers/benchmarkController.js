import { benchmarkService } from '../services/BenchmarkService.js';

export function runBenchmark(req, res, next) {
  try {
    const result = benchmarkService.run(req.body || {});
    res.json(result);
  } catch (err) {
    next(err);
  }
}
