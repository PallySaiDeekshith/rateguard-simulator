import { useState } from 'react';
import { BookOpen, Clock, Droplets, Layers } from 'lucide-react';

export function AlgorithmExplanationPage() {
  // Interactive mini-visualizers for educational clarity
  const [elapsedPercent, setElapsedPercent] = useState(30);
  const prevCount = 5;
  const currCount = 1;
  const limit = 5;
  const weight = (100 - elapsedPercent) / 100;
  const estimated = Number((prevCount * weight + currCount).toFixed(2));

  const [bucketTokens, setBucketTokens] = useState(3);
  const bucketCap = 5;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Algorithm Explanations (Beginner Guide)
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Learn how public API gateways protect servers from overload using three classic rate-limiting algorithms.
        </p>
      </div>

      {/* 1. Fixed Window Counter */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              1. Fixed Window Counter
            </h3>
            <p className="text-xs text-slate-500">
              Time: O(1) per request | Space: O(1) per API key
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 text-sm text-slate-700 leading-relaxed">
          <div className="space-y-3">
            <div>
              <h4 className="font-semibold text-slate-900">What problem it solves</h4>
              <p className="mt-1">
                Prevents a single developer or script from flooding an API by counting requests in fixed blocks of time (such as every 10 seconds or every minute).
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">How it works</h4>
              <p className="mt-1">
                Divide time into equal buckets: <code className="font-mono text-xs">[0s–10s)</code>,{' '}
                <code className="font-mono text-xs">[10s–20s)</code>, etc. Whenever a request arrives, check the counter for the current window. If{' '}
                <code className="font-mono text-xs">count &lt; limit</code>, allow it and increment the counter. When time enters a new window, reset the counter to 0.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">Internal Data Structure</h4>
              <pre className="mt-1 rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100 overflow-x-auto">
{`Map<apiKey, {
  count: number,         // e.g. 3
  windowStartMs: number  // e.g. 10000
}>`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <h4 className="font-semibold text-slate-900">Step-by-step example (Limit = 5 / 10s)</h4>
              <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2">
                <div className="flex justify-between">
                  <span>t = 2.0s (Window 0): 5 requests arrive</span>
                  <span className="font-semibold text-emerald-700">All 5 ALLOWED (count=5)</span>
                </div>
                <div className="flex justify-between">
                  <span>t = 8.0s (Window 0): 6th request arrives</span>
                  <span className="font-semibold text-rose-700">BLOCKED (5 ≥ 5)</span>
                </div>
                <div className="flex justify-between">
                  <span>t = 10.0s (Window 1): Counter resets to 0!</span>
                  <span className="font-semibold text-emerald-700">ALLOWED (count=1)</span>
                </div>
              </div>
            </div>

            {/* Small Visual Timeline */}
            <div>
              <h4 className="font-semibold text-slate-900">Boundary Burst Diagram</h4>
              <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs">
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="rounded border border-slate-200 bg-white p-2">
                    <p className="font-medium text-slate-700">Window 0 [0s–10s)</p>
                    <p className="mt-1 font-mono text-emerald-700">5 req at 9.5s ✓</p>
                  </div>
                  <div className="rounded border border-slate-200 bg-white p-2">
                    <p className="font-medium text-slate-700">Window 1 [10s–20s)</p>
                    <p className="mt-1 font-mono text-emerald-700">5 req at 10.2s ✓</p>
                  </div>
                </div>
                <p className="mt-2 text-center font-medium text-amber-900">
                  10 requests passed within 0.7 seconds (2× the 5 req/10s limit)!
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                <p className="font-semibold text-emerald-900">Advantages</p>
                <ul className="mt-1 list-disc pl-4 text-emerald-800 space-y-0.5">
                  <li>Simplest to implement</li>
                  <li>Tiny memory footprint</li>
                  <li>Fast O(1) increment</li>
                </ul>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-3">
                <p className="font-semibold text-rose-900">Disadvantages</p>
                <ul className="mt-1 list-disc pl-4 text-rose-800 space-y-0.5">
                  <li>2× burst at boundaries</li>
                  <li>Uneven traffic spikes</li>
                </ul>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              <strong>Real-world use:</strong> Simple internal microservices, basic Redis `INCR` + `EXPIRE` counters.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Sliding Window Counter */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              2. Sliding Window Counter
            </h3>
            <p className="text-xs text-slate-500">
              Time: O(1) per request | Space: O(1) per API key | Approximation of a true sliding log
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 text-sm text-slate-700 leading-relaxed">
          <div className="space-y-3">
            <div>
              <h4 className="font-semibold text-slate-900">What problem it solves</h4>
              <p className="mt-1">
                Fixes Fixed Window’s 2× boundary spike without storing every individual request timestamp in memory.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">How it works</h4>
              <p className="mt-1">
                Tracks only two numbers per client: the previous window’s count and the current window’s count. It estimates how many requests happened in the last rolling window by blending the overlapping part of the previous window with the current window.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">Internal Data Structure</h4>
              <pre className="mt-1 rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100 overflow-x-auto">
{`Map<apiKey, {
  previousCount: number,        // e.g. 5
  currentCount: number,         // e.g. 1
  currentWindowStartMs: number  // e.g. 10000
}>`}
              </pre>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                <p className="font-semibold text-emerald-900">Advantages</p>
                <ul className="mt-1 list-disc pl-4 text-emerald-800 space-y-0.5">
                  <li>Smooths boundary bursts</li>
                  <li>O(1) time & memory</li>
                  <li>Scales to millions of keys</li>
                </ul>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-3">
                <p className="font-semibold text-rose-900">Disadvantages</p>
                <ul className="mt-1 list-disc pl-4 text-rose-800 space-y-0.5">
                  <li>Approximation (assumes even distribution in previous window)</li>
                </ul>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              <strong>Real-world use:</strong> Cloudflare edge rate limiting, large public REST API gateways.
            </p>
          </div>

          {/* Interactive Weighted Formula Visualizer */}
          <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                Interactive Weighted Formula Explorer
              </h4>
              <p className="mt-1 text-xs text-slate-600">
                Suppose the previous 10s window had <strong>5 requests</strong> and the current window has <strong>1 request</strong> (Limit = 5). Slide how far we are into the current window:
              </p>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Elapsed into Current Window: {elapsedPercent}%</span>
                <span>Previous Window Overlap Weight: {weight.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={elapsedPercent}
                onChange={(e) => setElapsedPercent(Number(e.target.value))}
                className="mt-2 w-full accent-indigo-600"
              />
            </div>

            {/* Visual overlap bar */}
            <div className="space-y-1.5">
              <div className="flex h-7 overflow-hidden rounded-lg border border-slate-300 text-[11px] font-mono">
                <div
                  className="flex items-center justify-center bg-indigo-100 text-indigo-800"
                  style={{ width: `${100 - elapsedPercent}%` }}
                >
                  Prev overlap ({100 - elapsedPercent}%)
                </div>
                <div
                  className="flex items-center justify-center bg-sky-200 text-sky-900"
                  style={{ width: `${elapsedPercent}%` }}
                >
                  Curr ({elapsedPercent}%)
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs space-y-1">
              <p className="text-slate-500">
                Estimated = (Prev × (1 - elapsed / window)) + Curr
              </p>
              <p className="text-slate-900 font-semibold">
                Estimated = ({prevCount} × {weight.toFixed(2)}) + {currCount} ={' '}
                <span className="text-indigo-700">{estimated}</span>
              </p>
              <p className={estimated < limit ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                Decision: {estimated} {estimated < limit ? '<' : '≥'} {limit} →{' '}
                {estimated < limit ? 'NEXT REQUEST ALLOWED' : 'NEXT REQUEST BLOCKED'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Token Bucket */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Droplets className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">3. Token Bucket</h3>
            <p className="text-xs text-slate-500">
              Time: O(1) per request | Space: O(1) per API key | Controlled bursts up to bucket capacity
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 text-sm text-slate-700 leading-relaxed">
          <div className="space-y-3">
            <div>
              <h4 className="font-semibold text-slate-900">What problem it solves</h4>
              <p className="mt-1">
                Real users often send legitimate short bursts (like loading a page that makes 4 API calls at once) and then go quiet. Token Bucket permits short bursts while keeping the long-term average rate capped.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">How it works</h4>
              <p className="mt-1">
                Imagine a bucket that holds up to <code className="font-mono text-xs">capacity</code> tokens. New tokens drip into the bucket continuously at <code className="font-mono text-xs">refillRate</code> tokens per second (never overflowing capacity). Each request takes 1 token. If fewer than 1 token is inside, the request is blocked.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">Internal Data Structure</h4>
              <pre className="mt-1 rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100 overflow-x-auto">
{`Map<apiKey, {
  tokens: number,       // e.g. 3.5 (starts at capacity)
  lastRefillMs: number  // timestamp of last calculation
}>`}
              </pre>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                <p className="font-semibold text-emerald-900">Advantages</p>
                <ul className="mt-1 list-disc pl-4 text-emerald-800 space-y-0.5">
                  <li>Allows controlled bursts</li>
                  <li>Enforces steady average rate</li>
                  <li>O(1) lazy refill math</li>
                </ul>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-3">
                <p className="font-semibold text-rose-900">Disadvantages</p>
                <ul className="mt-1 list-disc pl-4 text-rose-800 space-y-0.5">
                  <li>Two parameters to tune (capacity & refill rate)</li>
                </ul>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              <strong>Real-world use:</strong> AWS API Gateway, Stripe API, GitHub API, network traffic shaping.
            </p>
          </div>

          {/* Visual Interactive Token Bucket */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/30 p-4 flex flex-col justify-between space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                Visual Token Bucket Demo (Capacity = {bucketCap})
              </h4>
              <p className="mt-1 text-xs text-slate-600">
                Try consuming tokens for incoming requests or refilling the bucket:
              </p>
            </div>

            <div className="flex items-center justify-center gap-6 py-2">
              {/* Bucket Visual */}
              <div className="relative flex h-44 w-32 flex-col justify-end overflow-hidden rounded-b-xl border-x-4 border-b-4 border-slate-700 bg-white p-1.5">
                <div
                  className="w-full rounded-b-md bg-emerald-500/80 transition-all duration-200"
                  style={{ height: `${(bucketTokens / bucketCap) * 100}%` }}
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="rounded bg-white/90 px-2 py-0.5 font-mono text-sm font-bold text-slate-900 shadow-xs">
                    {bucketTokens} / {bucketCap}
                  </span>
                  <span className="mt-1 text-[10px] font-medium text-slate-600 bg-white/80 px-1.5 rounded">
                    tokens
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <button
                  type="button"
                  onClick={() => setBucketTokens((t) => Math.max(0, t - 1))}
                  className="block w-full rounded-lg bg-indigo-600 px-3.5 py-2 font-medium text-white hover:bg-indigo-700"
                >
                  Consume 1 Token (Request)
                </button>
                <button
                  type="button"
                  onClick={() => setBucketTokens((t) => Math.min(bucketCap, t + 1))}
                  className="block w-full rounded-lg border border-emerald-300 bg-white px-3.5 py-2 font-medium text-emerald-800 hover:bg-emerald-50"
                >
                  + Refill 1 Token
                </button>
                <button
                  type="button"
                  onClick={() => setBucketTokens(bucketCap)}
                  className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Fill to Capacity
                </button>
                <p className="pt-1 font-medium">
                  Next request:{' '}
                  <span className={bucketTokens >= 1 ? 'text-emerald-700' : 'text-rose-700'}>
                    {bucketTokens >= 1 ? 'ALLOWED' : 'BLOCKED (empty)'}
                  </span>
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
              <BookOpen className="inline h-3.5 w-3.5 mr-1 text-indigo-600" />
              <strong>Interview Tip:</strong> We refill tokens <em>lazily</em> when a request arrives (`elapsed * refillRate`), avoiding background timers for every API key!
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
