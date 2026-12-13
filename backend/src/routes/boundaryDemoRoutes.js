import { Router } from 'express';
import { runBoundaryDemo } from '../controllers/boundaryDemoController.js';

const router = Router();

router.post('/run', runBoundaryDemo);

export default router;
