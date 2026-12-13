import { useEffect, useState } from 'react';
import { AlertTriangle, Play, RotateCcw } from 'lucide-react';
import { api } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';

export function BoundaryBurstPage() {
  const [limit, setLimit] = useState(5);
  const [windowSizeSeconds, setWindowSizeSeconds] = useState(10);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runDemo = async (customLimit = limit, customWindow = windowSizeSeconds) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.runBoundaryDemo({
        limit: Number(customLimit),
        windowSizeSeconds: Number(customWindow),
      });
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runDemo(5, 10);
  }, []);

  const handleResetAndReplay = () => {
    setLimit(5);
    setWindowSizeSeconds(10);
    runDemo(5, 10);
  };

  const panels = data
    ? [
        {
          key: 'fixedWindow',
          title: '1. Fixed Window Counter',
          subtitle: 'Counter resets completely at boundary',
          summary: data.summary.fixedWindow,
          highlightClass: 'border-amber-300 bg-amber-50/40',
        },
        {
          key: 'slidingWindow',
          title: '2. Sliding Window Counter',
          subtitle: 'Weights previous window count near boundary',
          summary: data.summary.slidingWindow,
          highlightClass: 'border-slate-200 bg-white',
        },
        {
          key: 'tokenBucket',
          title: '3. Token Bucket',
          subtitle: 'Only refills tokens gradually over elapsed time',
          summary: data.summary.tokenBucket,
          highlightClass: 'border-slate-200 bg-white',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Boundary Burst Demonstration
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Real algorithm execution showing what happens when a traffic burst arrives right before and right after a fixed window boundary.
        </p>
      </div>

      {/* Key Takeaway Callout */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="space-y-1 text-sm">
          <p className="font-semibold">
            Fixed Window Counter can allow up to 2 × the configured limit across a window boundary.
          </p>
          <p className="text-xs leading-relaxed text-amber-900">
            For example, with a limit of {data?.config?.limit ?? limit} requests per{' '}
            {data?.config?.windowSizeSeconds ?? windowSizeSeconds}s,{' '}
            {data?.config?.limit ?? limit} requests at the end of Window 0 and{' '}
            {data?.config?.limit ?? limit} more at the start of Window 1 all land within a single rolling{' '}
            {data?.config?.windowSizeSeconds ?? windowSizeSeconds}-second interval—yet Fixed Window allows all{' '}
            {(data?.config?.limit ?? limit) * 2}.
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Request Limit (per window)
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Window Duration (seconds)
              </label>
              <input
                type="number"
                min="1"
                max="120"
                value={windowSizeSeconds}
                onChange={(e) => setWindowSizeSeconds(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => runDemo(limit, windowSizeSeconds)}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              Generate Boundary Burst
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={handleResetAndReplay}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset & Replay Default
            </button>
          </div>
        </div>

        {error && (
          <p className="mt-3 text-sm text-rose-600">{error}</p>
        )}
      </div>

      {data && (
        <>
          {/* Three Visual Algorithm Panels */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {panels.map((panel) => (
              <div
                key={panel.key}
                className={`rounded-xl border p-5 shadow-xs ${panel.highlightClass}`}
              >
                <h3 className="text-base font-semibold text-slate-900">{panel.title}</h3>
                <p className="mt-0.5 text-xs text-slate-500">{panel.subtitle}</p>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                    <p className="text-[11px] text-slate-500">Received</p>
                    <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">
                      {panel.summary.received}
                    </p>
                  </div>
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5">
                    <p className="text-[11px] text-emerald-700">Allowed</p>
                    <p className="mt-0.5 font-mono text-base font-semibold text-emerald-800">
                      {panel.summary.allowed}
                    </p>
                  </div>
                  <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5">
                    <p className="text-[11px] text-rose-700">Blocked</p>
                    <p className="mt-0.5 font-mono text-base font-semibold text-rose-800">
                      {panel.summary.blocked}
                    </p>
                  </div>
                </div>

                {/* Rolling Interval Highlight */}
                <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-indigo-900">
                      Max admitted in rolling {data.config.windowSizeSeconds}s:
                    </span>
                    <span className="font-mono text-sm font-bold text-indigo-700">
                      {panel.summary.maxRollingWindowAllowed} / {data.config.limit}
                    </span>
                  </div>
                  {panel.summary.excessOverLimit > 0 && (
                    <p className="mt-1 text-[11px] font-medium text-amber-800">
                      Burst excess: +{panel.summary.excessOverLimit} requests (
                      {panel.summary.burstMultiplier}× configured limit)
                    </p>
                  )}
                </div>

                {/* Visual Timeline Strip */}
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Window 0 end</span>
                    <span className="font-mono font-semibold text-indigo-600">
                      Boundary ({data.boundaryTimestampSeconds}s)
                    </span>
                    <span>Window 1 start</span>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-2">
                    {data.requests.map((req, idx) => {
                      const decision = req.results[panel.key];
                      const isFirstAfter =
                        idx > 0 &&
                        req.phase === 'after_boundary' &&
                        data.requests[idx - 1].phase === 'before_boundary';
                      return (
                        <div key={req.requestId} className="flex flex-1 items-center gap-1">
                          {isFirstAfter && (
                            <div
                              className="h-7 w-0.5 shrink-0 bg-indigo-500"
                              title={`Window boundary at ${data.boundaryTimestampSeconds}s`}
                            />
                          )}
                          <div
                            title={`${req.requestId} @ ${req.timestampSeconds}s: ${
                              decision.allowed ? 'ALLOWED' : 'BLOCKED'
                            }`}
                            className={`flex h-7 flex-1 items-center justify-center rounded text-[10px] font-mono font-semibold text-white ${
                              decision.allowed ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          >
                            {req.index}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Detailed Request Timeline Table */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-slate-900">
                Request-by-Request Boundary Timeline
              </h3>
              <p className="text-xs text-slate-500">
                All {data.requests.length} requests occurred within a{' '}
                {(data.rollingSpanMs / 1000).toFixed(2)}s span across the{' '}
                {data.boundaryTimestampSeconds}s boundary.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-4 font-medium">#</th>
                    <th className="py-2.5 px-4 font-medium">Timestamp</th>
                    <th className="py-2.5 px-4 font-medium">Window Phase</th>
                    <th className="py-2.5 px-4 font-medium">Fixed Window</th>
                    <th className="py-2.5 px-4 font-medium">Sliding Window</th>
                    <th className="py-2.5 pl-4 font-medium">Token Bucket</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.requests.map((req) => (
                    <tr
                      key={req.requestId}
                      className={
                        req.phase === 'after_boundary' ? 'bg-slate-50/60' : ''
                      }
                    >
                      <td className="py-2.5 pr-4 font-mono text-xs font-medium text-slate-700">
                        {req.requestId}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-700">
                        {req.timestampSeconds.toFixed(2)}s
                      </td>
                      <td className="py-2.5 px-4 text-xs">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 font-medium ${
                            req.phase === 'before_boundary'
                              ? 'bg-slate-100 text-slate-700'
                              : 'bg-indigo-50 text-indigo-700'
                          }`}
                        >
                          {req.phase === 'before_boundary'
                            ? 'Before Boundary'
                            : 'After Boundary'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge allowed={req.results.fixedWindow.allowed} />
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge allowed={req.results.slidingWindow.allowed} />
                      </td>
                      <td className="py-2.5 pl-4">
                        <StatusBadge allowed={req.results.tokenBucket.allowed} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
