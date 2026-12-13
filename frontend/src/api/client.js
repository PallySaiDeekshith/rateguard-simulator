const API_BASE = '/api';

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed with status ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

export const api = {
  getHealth: () => requestJson('/health'),

  getSimulationState: (apiKey = 'CLIENT_A') =>
    requestJson(`/simulate/state?apiKey=${encodeURIComponent(apiKey)}`),

  updateSimulationConfig: (payload) =>
    requestJson('/simulate/config', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  sendSingleRequest: (payload) =>
    requestJson('/simulate/request', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  sendBatchRequests: (payload) =>
    requestJson('/simulate/batch', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  advanceTime: (payload) =>
    requestJson('/simulate/advance-time', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resetSimulation: (payload) =>
    requestJson('/simulate/reset', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  runBoundaryDemo: (payload) =>
    requestJson('/boundary-demo/run', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  runBenchmark: (payload) =>
    requestJson('/benchmark/run', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
