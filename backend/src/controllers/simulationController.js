import { simulationService } from '../services/SimulationService.js';

export function getState(req, res, next) {
  try {
    const apiKey = req.query.apiKey || 'CLIENT_A';
    const state = simulationService.getFullState(apiKey);
    res.json(state);
  } catch (err) {
    next(err);
  }
}

export function updateConfig(req, res, next) {
  try {
    const { apiKey = 'CLIENT_A', config } = req.body || {};
    simulationService.updateConfig(config || req.body);
    res.json(simulationService.getFullState(apiKey));
  } catch (err) {
    next(err);
  }
}

export function simulateRequest(req, res, next) {
  try {
    const { apiKey = 'CLIENT_A', config } = req.body || {};
    const result = simulationService.processRequest({ apiKey, config });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export function simulateBatch(req, res, next) {
  try {
    const { apiKey = 'CLIENT_A', count = 5, intervalMs = 0, config } = req.body || {};
    const result = simulationService.processBatch({
      apiKey,
      count,
      intervalMs,
      config,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export function advanceTime(req, res, next) {
  try {
    const { deltaMs, deltaSeconds, apiKey = 'CLIENT_A' } = req.body || {};
    const result = simulationService.advanceTime({
      deltaMs,
      deltaSeconds,
      apiKey,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export function resetSimulation(req, res, next) {
  try {
    const { config, apiKey = 'CLIENT_A' } = req.body || {};
    const result = simulationService.reset({ config, apiKey });
    res.json(result);
  } catch (err) {
    next(err);
  }
}
