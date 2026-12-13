import { boundaryDemoService } from '../services/BoundaryDemoService.js';

export function runBoundaryDemo(req, res, next) {
  try {
    const result = boundaryDemoService.run(req.body || {});
    res.json(result);
  } catch (err) {
    next(err);
  }
}
