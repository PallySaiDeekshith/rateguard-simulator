import { Router } from 'express';
import { runBenchmark } from '../controllers/benchmarkController.js';

const router = Router();

router.post('/run', runBenchmark);

export default router;
