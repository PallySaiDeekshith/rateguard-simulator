import { Router } from 'express';
import {
  advanceTime,
  getState,
  resetSimulation,
  simulateBatch,
  simulateRequest,
  updateConfig,
} from '../controllers/simulationController.js';

const router = Router();

router.get('/state', getState);
router.put('/config', updateConfig);
router.post('/request', simulateRequest);
router.post('/batch', simulateBatch);
router.post('/advance-time', advanceTime);
router.post('/reset', resetSimulation);

export default router;
