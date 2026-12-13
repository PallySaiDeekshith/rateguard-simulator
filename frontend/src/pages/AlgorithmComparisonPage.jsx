import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const COMPARISON_ROWS = [
  {
    metric: 'Time complexity',
    fixed: 'O(1) per request',
    sliding: 'O(1) per request',
    token: 'O(1) per request',
  },
  {
    metric: 'Space complexity',
    fixed: 'O(1) per client',
    sliding: 'O(1) per client',
    token: 'O(1) per client',
  },
  {
    metric: 'Request tracking method',
    fixed: 'Single integer counter + window start timestamp',
    sliding: 'Previous & current window counts + weighted overlap',
    token: 'Available token count + last refill timestamp',
  },
  {
    metric: 'Burst handling',
    fixed: 'Poor at boundaries (allows up to 2× limit)',
    sliding: 'Smooths bursts across window boundaries',
    token: 'Controlled bursts up to bucket capacity',
  },
  {
    metric: 'Memory usage',
    fixed: 'Minimal (2 numbers per key)',
    sliding: 'Very low (3 numbers per key)',
    token: 'Very low (2 numbers per key)',
  },
  {
    metric: 'Accuracy characteristics',
    fixed: 'Exact inside fixed boundaries; inaccurate on rolling window',
    sliding: 'Close approximation of a true sliding-window log',
    token: 'Exact continuous refill & capacity enforcement',
  },
  {
    metric: 'Implementation complexity',
    fixed: 'Very simple',
    sliding: 'Moderate (weighted interpolation)',
    token: 'Simple to moderate (floating-point refill math)',
  },
  {
    metric: 'Best use case',
    fixed: 'Simple internal quotas where strict rolling accuracy is not critical',
    sliding: 'Public REST APIs needing smooth rolling limits with low memory',
    token: 'APIs that want steady average rates while permitting short valid bursts',
  },
];

export function AlgorithmComparisonPage({ simState }) {
  const { stats } = simState;
  const total = stats.totalRequests;

  const pct = (val) => (total > 0 ? Number(((val / total) * 100).toFixed(1)) : 0);

  const chartData = [
    {
      name: 'Fixed Window',
      'Total Requests': total,
      'Allowed Requests': stats.byAlgorithm.fixedWindow.allowed,
      'Blocked Requests': stats.byAlgorithm.fixedWindow.blocked,
      allowancePct: pct(stats.byAlgorithm.fixedWindow.allowed),
    },
    {
      name: 'Sliding Window',
      'Total Requests': total,
      'Allowed Requests': stats.byAlgorithm.slidingWindow.allowed,
      'Blocked Requests': stats.byAlgorithm.slidingWindow.blocked,
      allowancePct: pct(stats.byAlgorithm.slidingWindow.allowed),
    },
    {
      name: 'Token Bucket',
      'Total Requests': total,
      'Allowed Requests': stats.byAlgorithm.tokenBucket.allowed,
      'Blocked Requests': stats.byAlgorithm.tokenBucket.blocked,
      allowancePct: pct(stats.byAlgorithm.tokenBucket.allowed),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Algorithm Comparison
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Side-by-side comparison of engineering trade-offs and live outcomes on the exact same incoming request stream.
        </p>
      </div>

      {/* Live Comparison Chart & Allowance Percentages */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              Live Request Stream Outcomes
            </h3>
            <p className="text-xs text-slate-500">
              All three algorithms processed the exact same {total} simulated request(s) under the active configuration.
            </p>
          </div>

          {total === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500">
              Send requests in the Manual Simulator to compare live outcomes here.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Total Requests" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Allowed Requests" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Blocked Requests" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Allowance Percentage + Why Results Differ */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h3 className="text-base font-semibold text-slate-900">
            Allowance Percentage
          </h3>
          <div className="space-y-3">
            {chartData.map((item) => (
              <div key={item.name} className="space-y-1">
                <div className="flex justify-between text-xs font-medium text-slate-700">
                  <span>{item.name}</span>
                  <span className="font-mono">{item.allowancePct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{ width: `${item.allowancePct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
              Why their results differ
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              <strong>Fixed Window</strong> drops its count to zero the instant a new window starts, so requests right after a boundary always pass.{' '}
              <strong>Sliding Window Counter</strong> remembers the previous window’s load and blends it in, blocking early spikes.{' '}
              <strong>Token Bucket</strong> refills smoothly every fraction of a second rather than waiting for a whole window reset.
            </p>
          </div>
        </div>
      </div>

      {/* Structured Comparison Matrix */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-4 text-base font-semibold text-slate-900">
          Architectural Comparison Matrix
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4 font-medium">Metric</th>
                <th className="py-3 px-4 font-medium text-indigo-700">
                  Fixed Window Counter
                </th>
                <th className="py-3 px-4 font-medium text-indigo-700">
                  Sliding Window Counter
                </th>
                <th className="py-3 pl-4 font-medium text-indigo-700">Token Bucket</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.metric} className="align-top hover:bg-slate-50">
                  <td className="py-3 pr-4 font-medium text-slate-900 whitespace-nowrap">
                    {row.metric}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{row.fixed}</td>
                  <td className="py-3 px-4 text-slate-600">{row.sliding}</td>
                  <td className="py-3 pl-4 text-slate-600">{row.token}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
