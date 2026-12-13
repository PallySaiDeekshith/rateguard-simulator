import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Gauge,
  PlayCircle,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SummaryCard } from '../components/SummaryCard';

export function OverviewPage({ simState, onNavigate }) {
  const { stats, config, history, currentTimeMs } = simState;
  const fw = stats.byAlgorithm.fixedWindow;
  const sw = stats.byAlgorithm.slidingWindow;
  const tb = stats.byAlgorithm.tokenBucket;

  const avgAllowed =
    stats.totalRequests > 0
      ? Math.round((fw.allowed + sw.allowed + tb.allowed) / 3)
      : 0;
  const avgBlocked =
    stats.totalRequests > 0
      ? Math.round((fw.blocked + sw.blocked + tb.blocked) / 3)
      : 0;

  // Group request history by simulated second for the Requests Over Time chart
  const timeBucketsMap = new Map();
  history.forEach((item) => {
    const secLabel = `${(item.timestampMs / 1000).toFixed(1)}s`;
    if (!timeBucketsMap.has(secLabel)) {
      timeBucketsMap.set(secLabel, {
        time: secLabel,
        total: 0,
        fixedAllowed: 0,
        slidingAllowed: 0,
        tokenAllowed: 0,
      });
    }
    const bucket = timeBucketsMap.get(secLabel);
    bucket.total += 1;
    if (item.results.fixedWindow.allowed) bucket.fixedAllowed += 1;
    if (item.results.slidingWindow.allowed) bucket.slidingAllowed += 1;
    if (item.results.tokenBucket.allowed) bucket.tokenAllowed += 1;
  });
  const timeSeriesData = Array.from(timeBucketsMap.values());

  const allowedVsBlockedData = [
    { name: 'Fixed Window', Allowed: fw.allowed, Blocked: fw.blocked },
    { name: 'Sliding Window', Allowed: sw.allowed, Blocked: sw.blocked },
    { name: 'Token Bucket', Allowed: tb.allowed, Blocked: tb.blocked },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Dashboard Overview
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Real-time summary from the backend simulation engine across all three rate-limiting algorithms.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('simulator')}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <PlayCircle className="h-4 w-4" />
            Open Manual Simulator
          </button>
          <button
            type="button"
            onClick={() => onNavigate('boundary')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Activity className="h-4 w-4 text-indigo-600" />
            Boundary Burst Demo
          </button>
        </div>
      </div>

      {/* Four Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Requests"
          value={stats.totalRequests}
          subtitle={`Simulated clock: ${(currentTimeMs / 1000).toFixed(1)}s`}
          icon={Activity}
          accent="indigo"
          tooltip="Total API requests sent in the current Manual Simulator session."
        />
        <SummaryCard
          title="Requests Allowed"
          value={stats.totalRequests === 0 ? 0 : `${avgAllowed} avg`}
          subtitle={`FW: ${fw.allowed} | SW: ${sw.allowed} | TB: ${tb.allowed}`}
          icon={CheckCircle2}
          accent="emerald"
          tooltip="Requests admitted per algorithm. Each algorithm evaluates the exact same incoming requests independently."
        />
        <SummaryCard
          title="Requests Blocked"
          value={stats.totalRequests === 0 ? 0 : `${avgBlocked} avg`}
          subtitle={`FW: ${fw.blocked} | SW: ${sw.blocked} | TB: ${tb.blocked}`}
          icon={ShieldAlert}
          accent="rose"
          tooltip="Requests rejected (HTTP 429 equivalent) when quota or tokens were exhausted."
        />
        <SummaryCard
          title="Current Rate Limit"
          value={`${config.limit} req / ${config.windowSizeSeconds}s`}
          subtitle={`Bucket: ${config.bucketCapacity} cap @ ${config.refillRatePerSecond}/s`}
          icon={Sliders}
          accent="slate"
          tooltip="Active policy configured for Window algorithms and Token Bucket."
        />
      </div>

      {/* How to use this simulator */}
      <section className="rounded-xl border border-indigo-100 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              How to use this simulator
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Follow these four steps to see how public API providers protect their servers from traffic spikes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explanation')}
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Read Beginner Guide <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
              1. Pick an API Key
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Switch between keys like <span className="font-mono font-medium">CLIENT_A</span> and{' '}
              <span className="font-mono font-medium">CLIENT_B</span> in Manual Simulator to see isolated quotas.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
              2. Send Burst Requests
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Click <strong>Send Request</strong> or <strong>Send 5 Requests</strong> to watch all three algorithms decide immediately.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
              3. Advance Simulated Time
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Jump forward by 1s, 5s, or 10s without waiting in real time to observe window resets and token refills.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
              4. Test Boundary & Benchmark
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Explore the <strong>Boundary Burst Demo</strong> and run the <strong>1,000+ request Benchmark</strong> for empirical metrics.
            </p>
          </div>
        </div>
      </section>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">Requests Over Time</h3>
            <p className="text-xs text-slate-500">
              Incoming requests vs. requests allowed by each algorithm at each simulated timestamp
            </p>
          </div>
          {timeSeriesData.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-center px-4">
              <Gauge className="h-8 w-8 text-slate-400" />
              <p className="mt-2 text-sm font-medium text-slate-700">No requests simulated yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Send requests in the Manual Simulator to populate this timeline.
              </p>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeSeriesData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="time" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="total" name="Sent" stroke="#64748b" strokeWidth={2} />
                  <Line type="monotone" dataKey="fixedAllowed" name="Fixed Window Allowed" stroke="#4f46e5" strokeWidth={2} />
                  <Line type="monotone" dataKey="slidingAllowed" name="Sliding Window Allowed" stroke="#0284c7" strokeWidth={2} />
                  <Line type="monotone" dataKey="tokenAllowed" name="Token Bucket Allowed" stroke="#059669" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">Allowed vs. Blocked</h3>
            <p className="text-xs text-slate-500">
              Cumulative decisions across all requests in the current session
            </p>
          </div>
          {stats.totalRequests === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-center px-4">
              <CheckCircle2 className="h-8 w-8 text-slate-400" />
              <p className="mt-2 text-sm font-medium text-slate-700">Waiting for traffic</p>
              <p className="mt-1 text-xs text-slate-500">
                Use Manual Simulator to compare how each algorithm admits or blocks traffic.
              </p>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={allowedVsBlockedData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Allowed" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Blocked" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Algorithm Comparison Summary */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Algorithm Comparison Summary
            </h3>
            <p className="text-xs text-slate-500">
              Live allowance rates from the current simulator session
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('comparison')}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Full comparison →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Algorithm</th>
                <th className="py-2.5 px-4 font-medium">Allowed</th>
                <th className="py-2.5 px-4 font-medium">Blocked</th>
                <th className="py-2.5 px-4 font-medium">Allow Rate</th>
                <th className="py-2.5 pl-4 font-medium">Key Behavior</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                {
                  name: 'Fixed Window Counter',
                  data: fw,
                  note: 'Resets cleanly at window boundaries; susceptible to 2x boundary bursts.',
                },
                {
                  name: 'Sliding Window Counter',
                  data: sw,
                  note: 'Weights previous + current windows in O(1) to smooth boundary spikes.',
                },
                {
                  name: 'Token Bucket',
                  data: tb,
                  note: 'Refills continuously; permits controlled bursts up to bucket capacity.',
                },
              ].map((row) => {
                const rate =
                  stats.totalRequests > 0
                    ? `${((row.data.allowed / stats.totalRequests) * 100).toFixed(1)}%`
                    : '—';
                return (
                  <tr key={row.name}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{row.name}</td>
                    <td className="py-3 px-4 font-mono text-emerald-700">{row.data.allowed}</td>
                    <td className="py-3 px-4 font-mono text-rose-700">{row.data.blocked}</td>
                    <td className="py-3 px-4 font-mono text-slate-700">{rate}</td>
                    <td className="py-3 pl-4 text-xs text-slate-600">{row.note}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
