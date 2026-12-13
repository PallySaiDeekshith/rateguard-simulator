import { useEffect, useState } from 'react';
import {
  Clock,
  FastForward,
  KeyRound,
  RotateCcw,
  Send,
  Zap,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { TooltipInfo } from '../components/TooltipInfo';

export function ManualSimulatorPage({
  simState,
  selectedApiKey,
  onSelectApiKey,
  onSendSingle,
  onSendBatch,
  onAdvanceTime,
  onReset,
  busy,
  error,
}) {
  const [configForm, setConfigForm] = useState(simState.config);
  const [customKey, setCustomKey] = useState('');
  const [customAdvanceSec, setCustomAdvanceSec] = useState('3');

  useEffect(() => {
    setConfigForm(simState.config);
  }, [simState.config]);

  const parsedConfig = {
    limit: Number(configForm.limit),
    windowSizeSeconds: Number(configForm.windowSizeSeconds),
    bucketCapacity: Number(configForm.bucketCapacity),
    refillRatePerSecond: Number(configForm.refillRatePerSecond),
  };

  const latestForKey = [...simState.history]
    .reverse()
    .find((item) => item.apiKey === selectedApiKey);

  const fwState = simState.states.fixedWindow;
  const swState = simState.states.slidingWindow;
  const tbState = simState.states.tokenBucket;

  const fwDecision = latestForKey?.results?.fixedWindow;
  const swDecision = latestForKey?.results?.slidingWindow;
  const tbDecision = latestForKey?.results?.tokenBucket;

  const handleAddCustomKey = (e) => {
    e.preventDefault();
    const trimmed = customKey.trim();
    if (!trimmed) return;
    onSelectApiKey(trimmed);
    setCustomKey('');
  };

  const cardBorderClass = (decision) => {
    if (!decision) return 'border-slate-200';
    return decision.allowed ? 'border-emerald-300' : 'border-rose-300';
  };

  const tokenPercent = Math.min(
    100,
    Math.max(0, (tbState.availableTokens / (tbState.capacity || 1)) * 100)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Manual Request Simulator
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Send requests manually, switch API keys, and advance simulated time to watch all three algorithms react side by side.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm shadow-xs">
          <Clock className="h-4 w-4 text-indigo-600" />
          <span className="text-slate-500">Simulated Time:</span>
          <span className="font-mono font-semibold text-slate-900">
            {(simState.currentTimeMs / 1000).toFixed(2)}s
          </span>
          <span className="text-xs text-slate-400">({simState.currentTimeMs} ms)</span>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Configuration & Action Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          {/* API Key Selector */}
          <div className="lg:col-span-1">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <KeyRound className="h-3.5 w-3.5 text-indigo-600" />
              Active API Key
              <TooltipInfo text="Each API key maintains completely independent counters and buckets on the backend." />
            </label>
            <select
              value={selectedApiKey}
              onChange={(e) => onSelectApiKey(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              {simState.apiKeys.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
            <form onSubmit={handleAddCustomKey} className="mt-2 flex gap-1.5">
              <input
                type="text"
                value={customKey}
                onChange={(e) => setCustomKey(e.target.value)}
                placeholder="New key (e.g. DEV_1)"
                className="min-w-0 flex-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-mono focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Use
              </button>
            </form>
          </div>

          {/* Request Limit */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              Request Limit
              <TooltipInfo text="Maximum requests allowed per time window (for Fixed & Sliding Window)." />
            </label>
            <input
              type="number"
              min="1"
              max="10000"
              value={configForm.limit}
              onChange={(e) =>
                setConfigForm((prev) => ({ ...prev, limit: e.target.value }))
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-400">requests / window</p>
          </div>

          {/* Window Duration */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              Window Duration (s)
              <TooltipInfo text="Length of each rate-limit window in seconds." />
            </label>
            <input
              type="number"
              min="1"
              max="3600"
              step="1"
              value={configForm.windowSizeSeconds}
              onChange={(e) =>
                setConfigForm((prev) => ({
                  ...prev,
                  windowSizeSeconds: e.target.value,
                }))
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-400">seconds</p>
          </div>

          {/* Bucket Capacity */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              Bucket Capacity
              <TooltipInfo text="Maximum tokens the Token Bucket can hold (controls max burst size)." />
            </label>
            <input
              type="number"
              min="1"
              max="10000"
              value={configForm.bucketCapacity}
              onChange={(e) =>
                setConfigForm((prev) => ({
                  ...prev,
                  bucketCapacity: e.target.value,
                }))
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-400">max tokens</p>
          </div>

          {/* Refill Rate */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              Token Refill Rate
              <TooltipInfo text="How many tokens are added to the bucket per second of simulated time." />
            </label>
            <input
              type="number"
              min="0"
              max="1000"
              step="0.1"
              value={configForm.refillRatePerSecond}
              onChange={(e) =>
                setConfigForm((prev) => ({
                  ...prev,
                  refillRatePerSecond: e.target.value,
                }))
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-400">tokens / second</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => onSendSingle(selectedApiKey, parsedConfig)}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Send Request
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onSendBatch(selectedApiKey, 5, parsedConfig)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
            >
              <Zap className="h-4 w-4" />
              Send 5 Requests
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onSendBatch(selectedApiKey, 10, parsedConfig)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
            >
              <Zap className="h-4 w-4" />
              Send 10 Requests
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onReset(selectedApiKey, parsedConfig)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Simulation
            </button>
          </div>

          {/* Manual Time Advancement Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <FastForward className="h-3.5 w-3.5" />
              Advance Time:
            </span>
            {[1, 2, 5, 10].map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={busy}
                onClick={() => onAdvanceTime(sec, selectedApiKey)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-mono font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                +{sec}s
              </button>
            ))}
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="0.1"
                step="0.5"
                value={customAdvanceSec}
                onChange={(e) => setCustomAdvanceSec(e.target.value)}
                className="w-16 rounded-md border border-slate-200 px-2 py-1 text-xs font-mono"
                aria-label="Custom seconds to advance"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => onAdvanceTime(Number(customAdvanceSec), selectedApiKey)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                +Custom
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Three Side-by-Side Algorithm Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Card 1: Fixed Window Counter */}
        <div
          className={`rounded-xl border-2 bg-white p-5 shadow-xs ${cardBorderClass(
            fwDecision
          )}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Fixed Window Counter
              </h3>
              <p className="text-xs text-slate-500">
                Counts requests inside fixed {(fwState.windowEndMs - fwState.windowStartMs) / 1000}s buckets
              </p>
            </div>
            {fwDecision ? (
              <StatusBadge allowed={fwDecision.allowed} size="lg" />
            ) : (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                READY
              </span>
            )}
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">Current Count</dt>
              <dd className="mt-0.5 font-mono text-lg font-semibold text-slate-900">
                {fwState.currentCount} / {fwState.limit}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">Remaining Quota</dt>
              <dd className="mt-0.5 font-mono text-lg font-semibold text-indigo-700">
                {fwState.remaining}
              </dd>
            </div>
          </dl>

          <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Active Window:</span>
              <span className="font-mono font-medium">
                {(fwState.windowStartMs / 1000).toFixed(1)}s – {(fwState.windowEndMs / 1000).toFixed(1)}s
              </span>
            </div>
            <div className="flex justify-between">
              <span>Window Resets In:</span>
              <span className="font-mono font-medium">
                {(fwState.resetInMs / 1000).toFixed(2)}s
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Sliding Window Counter */}
        <div
          className={`rounded-xl border-2 bg-white p-5 shadow-xs ${cardBorderClass(
            swDecision
          )}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Sliding Window Counter
              </h3>
              <p className="text-xs text-slate-500">
                Weighted blend of previous & current windows
              </p>
            </div>
            {swDecision ? (
              <StatusBadge allowed={swDecision.allowed} size="lg" />
            ) : (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                READY
              </span>
            )}
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">Prev / Curr Window</dt>
              <dd className="mt-0.5 font-mono text-lg font-semibold text-slate-900">
                {swState.previousCount} / {swState.currentCount}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">Remaining Est. Quota</dt>
              <dd className="mt-0.5 font-mono text-lg font-semibold text-indigo-700">
                {swState.remainingEstimated}
              </dd>
            </div>
          </dl>

          <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Weighted Estimated Count:</span>
              <span className="font-mono font-semibold text-slate-900">
                {swState.estimatedCount} / {swState.limit}
              </span>
            </div>
            <div className="rounded-md bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-700">
              {swState.previousCount} × {swState.weight} + {swState.currentCount} ={' '}
              {swState.estimatedCount}
            </div>
          </div>
        </div>

        {/* Card 3: Token Bucket */}
        <div
          className={`rounded-xl border-2 bg-white p-5 shadow-xs ${cardBorderClass(
            tbDecision
          )}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Token Bucket</h3>
              <p className="text-xs text-slate-500">
                Continuous refill at {tbState.refillRatePerSecond} tokens/sec
              </p>
            </div>
            {tbDecision ? (
              <StatusBadge allowed={tbDecision.allowed} size="lg" />
            ) : (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                READY
              </span>
            )}
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">Available Tokens</dt>
              <dd className="mt-0.5 font-mono text-lg font-semibold text-slate-900">
                {tbState.availableTokens}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">Bucket Capacity</dt>
              <dd className="mt-0.5 font-mono text-lg font-semibold text-indigo-700">
                {tbState.capacity}
              </dd>
            </div>
          </dl>

          <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${tokenPercent}%` }}
              />
            </div>
            <div className="flex justify-between">
              <span>Refill Rate:</span>
              <span className="font-mono font-medium">
                {tbState.refillRatePerSecond} tokens/s
              </span>
            </div>
            <div className="flex justify-between">
              <span>Next Full Token:</span>
              <span className="font-mono font-medium">
                {tbState.msUntilNextToken === 0
                  ? 'Ready now'
                  : `${(tbState.msUntilNextToken / 1000).toFixed(2)}s`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Request History Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Request History ({simState.history.length})
            </h3>
            <p className="text-xs text-slate-500">
              Every request is processed at the exact same simulated timestamp across all three algorithms.
            </p>
          </div>
        </div>

        {simState.history.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 py-10 text-center text-sm text-slate-500">
            No requests sent yet. Click <strong>Send Request</strong> above to start the simulation.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Request ID</th>
                  <th className="py-2.5 px-4 font-medium">API Key</th>
                  <th className="py-2.5 px-4 font-medium">Simulated Timestamp</th>
                  <th className="py-2.5 px-4 font-medium">Fixed Window Result</th>
                  <th className="py-2.5 px-4 font-medium">Sliding Window Result</th>
                  <th className="py-2.5 pl-4 font-medium">Token Bucket Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...simState.history].reverse().map((row) => (
                  <tr key={row.requestId} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-mono text-xs font-medium text-slate-700">
                      {row.requestId}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-700">
                      {row.apiKey}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-600">
                      {(row.timestampMs / 1000).toFixed(2)}s ({row.timestampMs}ms)
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusBadge allowed={row.results.fixedWindow.allowed} />
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusBadge allowed={row.results.slidingWindow.allowed} />
                    </td>
                    <td className="py-2.5 pl-4">
                      <StatusBadge allowed={row.results.tokenBucket.allowed} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
