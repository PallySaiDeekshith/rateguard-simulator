import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import { Layout } from './components/Layout';
import { OverviewPage } from './pages/OverviewPage';
import { ManualSimulatorPage } from './pages/ManualSimulatorPage';
import { AlgorithmComparisonPage } from './pages/AlgorithmComparisonPage';
import { BoundaryBurstPage } from './pages/BoundaryBurstPage';
import { BenchmarkPage } from './pages/BenchmarkPage';
import { AlgorithmExplanationPage } from './pages/AlgorithmExplanationPage';

const INITIAL_SIM_STATE = {
  currentTimeMs: 0,
  config: {
    limit: 5,
    windowSizeSeconds: 10,
    bucketCapacity: 5,
    refillRatePerSecond: 0.5,
  },
  apiKeys: ['CLIENT_A', 'CLIENT_B', 'CLIENT_C'],
  states: {
    apiKey: 'CLIENT_A',
    fixedWindow: { currentCount: 0, limit: 5, remaining: 5, windowStartMs: 0, windowEndMs: 10000, resetInMs: 10000 },
    slidingWindow: { previousCount: 0, currentCount: 0, weight: 1, estimatedCount: 0, limit: 5, remainingEstimated: 5 },
    tokenBucket: { availableTokens: 5, capacity: 5, refillRatePerSecond: 0.5, msUntilNextToken: 0 },
  },
  stats: {
    totalRequests: 0,
    byAlgorithm: {
      fixedWindow: { allowed: 0, blocked: 0 },
      slidingWindow: { allowed: 0, blocked: 0 },
      tokenBucket: { allowed: 0, blocked: 0 },
    },
  },
  history: [],
};

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedApiKey, setSelectedApiKey] = useState('CLIENT_A');
  const [simState, setSimState] = useState(INITIAL_SIM_STATE);
  const [backendConnected, setBackendConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const fetchState = useCallback(async (apiKeyToFetch) => {
    try {
      const data = await api.getSimulationState(apiKeyToFetch);
      setSimState(data);
      setBackendConnected(true);
      setError('');
    } catch (err) {
      if (!err.status) {
        setBackendConnected(false);
        setError(
          `Unable to reach RateGuard backend API (${err.message}). Make sure the Express server is running on port 5000.`
        );
      } else {
        setError(err.message);
      }
    }
  }, []);

  useEffect(() => {
    fetchState(selectedApiKey);
  }, [fetchState, selectedApiKey]);

  const handleSelectApiKey = (newKey) => {
    setSelectedApiKey(newKey);
  };

  const handleSendSingle = async (apiKey, config) => {
    setBusy(true);
    setError('');
    try {
      const data = await api.sendSingleRequest({ apiKey, config });
      setSimState(data);
      setBackendConnected(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSendBatch = async (apiKey, count, config) => {
    setBusy(true);
    setError('');
    try {
      const data = await api.sendBatchRequests({ apiKey, count, config });
      setSimState(data);
      setBackendConnected(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAdvanceTime = async (deltaSeconds, apiKey) => {
    setBusy(true);
    setError('');
    try {
      const data = await api.advanceTime({ deltaSeconds, apiKey });
      setSimState(data);
      setBackendConnected(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (apiKey, config) => {
    setBusy(true);
    setError('');
    try {
      const data = await api.resetSimulation({ apiKey, config });
      setSimState(data);
      setBackendConnected(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Layout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      backendConnected={backendConnected}
      simulatedTimeMs={simState.currentTimeMs}
    >
      {activeTab === 'overview' && (
        <OverviewPage simState={simState} onNavigate={setActiveTab} />
      )}
      {activeTab === 'simulator' && (
        <ManualSimulatorPage
          simState={simState}
          selectedApiKey={selectedApiKey}
          onSelectApiKey={handleSelectApiKey}
          onSendSingle={handleSendSingle}
          onSendBatch={handleSendBatch}
          onAdvanceTime={handleAdvanceTime}
          onReset={handleReset}
          busy={busy}
          error={error}
        />
      )}
      {activeTab === 'comparison' && (
        <AlgorithmComparisonPage simState={simState} />
      )}
      {activeTab === 'boundary' && <BoundaryBurstPage />}
      {activeTab === 'benchmark' && <BenchmarkPage />}
      {activeTab === 'explanation' && <AlgorithmExplanationPage />}
    </Layout>
  );
}
