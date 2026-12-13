import { useState } from 'react';
import { Gauge, Info, Play } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';

export function BenchmarkPage() {
  const [totalRequests, setTotalRequests] = useState(2000);
  const [limit, setLimit] = useState(10);
  const [windowSizeSeconds, setWindowSizeSeconds] = useState(10);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRun = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.runBenchmark({
        totalRequests: Number(totalRequests),
        limit: Number(limit),
        windowSizeSeconds: Number(windowSizeSeconds),
      });
      setReport(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const execTimeChartData = report
    ? report.results.map((r) => ({
        name: r.name.replace(' (Baseline)', ''),
        'Total Time (ms)': r.totalExecutionTimeMs,
        'Avg/Req (µs)': r.avgProcessingTimeUs,
      }))
    : [];

  const allowBlockChartData = report
    ? report.results.map((r) => ({
        name: r.name.replace(' (Baseline)', ''),
        Allowed: r.requestsAllowed,
        Blocked: r.requestsBlocked,
      }))
    : [];

  const rollingChartData = report
    ? report.results.map((r) => ({
        name: r.name.replace(' (Baseline)', ''),
        'Max Rolling Admitted': r.maxRollingWindowAllowed,
        'Boundary Burst Excess': r.boundaryBurstExcess,
      }))
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Benchmark Results
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Execute at least 1,000 boundary-clustered requests on the backend across all three algorithms plus a Naive Window Log baseline.
        </p>
      </div>

      {/* Benchmark Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Dataset Size (min 1,000)
              </label>
              <input
                type="number"
                min="1000"
                max="25000"
                step="500"
                value={totalRequests}
                onChange={(e) => setTotalRequests(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Rate Limit (req / window)
              </label>
              <input
                type="number"
                min="1"
                max="1000"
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
                max="3600"
                value={windowSizeSeconds}
                onChange={(e) => setWindowSizeSeconds(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleRun}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {loading ? 'Running Benchmark...' : 'Run Benchmark'}
          </button>
        </div>

        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
      </div>

      {/* Microbenchmark Disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
        <p>
          <strong>Methodology & Timing Note:</strong> All implementations evaluate the exact same boundary-clustered request dataset in isolated memory. Microbenchmark timings are measured live on the Node.js backend via{' '}
          <code className="font-mono text-slate-800">process.hrtime.bigint()</code> and can vary based on your machine’s CPU, V8 JIT warmup, and background load.
        </p>
      </div>

      {!report ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center px-4">
          <Gauge className="h-10 w-10 text-indigo-500" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            Ready to Run Benchmark
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Click <strong>Run Benchmark</strong> above to measure real execution times, throughput, and boundary burst behavior across {Number(totalRequests).toLocaleString()} requests.
          </p>
        </div>
      ) : (
        <>
          {/* Comparison Table */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Measured Benchmark Metrics
                </h3>
                <p className="text-xs text-slate-500">
                  {report.datasetSummary.totalRequests.toLocaleString()} boundary-clustered requests | Limit:{' '}
                  {report.config.limit} req / {report.config.windowSizeSeconds}s | Executed at{' '}
                  {new Date(report.executedAt).toLocaleTimeString()}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-4 font-medium">Algorithm</th>
                    <th className="py-2.5 px-3 font-medium">Complexity</th>
                    <th className="py-2.5 px-3 font-medium">Total Time</th>
                    <th className="py-2.5 px-3 font-medium">Avg / Req</th>
                    <th className="py-2.5 px-3 font-medium">Allowed</th>
                    <th className="py-2.5 px-3 font-medium">Blocked</th>
                    <th className="py-2.5 px-3 font-medium">Max Rolling</th>
                    <th className="py-2.5 pl-3 font-medium">Burst Excess</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.results.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {row.name}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-600">
                        {row.complexity}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs font-semibold text-indigo-700">
                        {row.totalExecutionTimeMs.toFixed(4)} ms
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-700">
                        {row.avgProcessingTimeUs.toFixed(4)} µs
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-emerald-700">
                        {row.requestsAllowed.toLocaleString()} ({row.allowancePercent}%)
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-rose-700">
                        {row.requestsBlocked.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs font-semibold text-slate-900">
                        {row.maxRollingWindowAllowed}
                      </td>
                      <td className="py-3 pl-3 font-mono text-xs">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${
                            row.boundaryBurstExcess > 0
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          +{row.boundaryBurstExcess}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Benchmark Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Execution Time Chart */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-base font-semibold text-slate-900">
                Execution Time (ms)
              </h3>
              <p className="mb-4 text-xs text-slate-500">
                Lower is faster across {report.config.totalRequests.toLocaleString()} requests
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={execTimeChartData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip />
                    <Bar dataKey="Total Time (ms)" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Allowed vs Blocked Chart */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-base font-semibold text-slate-900">
                Allowed vs. Blocked
              </h3>
              <p className="mb-4 text-xs text-slate-500">
                Total admission counts on the shared dataset
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={allowBlockChartData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="Allowed" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Blocked" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Rolling-Window Admission Comparison */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-base font-semibold text-slate-900">
                Rolling-Window Peak Admission
              </h3>
              <p className="mb-4 text-xs text-slate-500">
                Max requests admitted in any {report.config.windowSizeSeconds}s rolling window (limit = {report.config.limit})
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={rollingChartData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <ReferenceLine
                      y={report.config.limit}
                      stroke="#64748b"
                      strokeDasharray="4 4"
                      label={{ value: 'Limit', position: 'insideTopRight', fontSize: 11 }}
                    />
                    <Bar
                      dataKey="Max Rolling Admitted"
                      fill="#0284c7"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="Boundary Burst Excess"
                      fill="#f59e0b"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
