# RateGuard – Public API Rate Limiting Simulator

**Live Demo:** https://rateguard-simulator.vercel.app  
**Repository:** https://github.com/PallySaiDeekshith/rateguard-simulator

**Project Demo Video:** https://github.com/user-attachments/assets/b6f85b68-8e60-4dd5-94e8-4f05b1b8b2c3

RateGuard is a full-stack educational engineering simulator that demonstrates how public API providers protect their infrastructure from traffic spikes and enforce fair usage across API keys. It implements **Fixed Window Counter**, **Sliding Window Counter**, and **Token Bucket** from scratch on a Node.js + Express backend, compares them against a **Naive Sliding Window Log** baseline in real microbenchmarks, and visualizes every decision in a React + Tailwind CSS + Recharts dashboard.

---

## Problem Statement

Public APIs expose shared compute and database resources to thousands of external developers. Without rate limiting:
- A buggy client loop or intentional traffic spike can starve other users or crash backend services.
- Simple rate-limiting algorithms (like Fixed Window Counter) suffer from subtle edge cases—most notably **boundary bursts**, where a client can slip through up to **2× the configured limit** across two adjacent windows.
- Storing full request logs for every API key (`O(N)` memory and scan time) becomes expensive at scale.

RateGuard lets engineers and students interactively send requests, advance simulated time without waiting in real time, isolate state per API key, reproduce boundary bursts, and run real multi-thousand-request benchmarks.

---

## Real-World Use Case

Imagine a SaaS company offering a public developer API where each developer receives an API key (`CLIENT_A`, `CLIENT_B`, etc.) with a quota such as **5 requests per 10 seconds**:
- Every incoming request is checked against the caller's API key state.
- If quota/tokens are available, the request is **ALLOWED** (`200 OK`).
- Otherwise, the request is **BLOCKED** (`429 Too Many Requests` equivalent).
- Each API key maintains independent counters/buckets so one noisy neighbor never blocks another client.

---

## Advantages of Rate Limiting

- **Blocks Bot Attacks & Automated Scraping:** Stops malicious bots from scraping product catalogs, spamming endpoints, or harvesting data at machine speed.
- **Mitigates DDoS & Brute-Force Attempts:** Absorbs and drops application-layer (L7) traffic floods, login/password guessing, and OTP-spamming attacks before they reach core business logic.
- **Protects Server & Database Stability:** Prevents sudden traffic bursts or accidental infinite loops in a developer's client code from exhausting CPU, memory, or database connection pools.
- **Prevents the "Noisy Neighbor" Problem:** Isolates traffic quotas per API key so one aggressive client cannot slow down or take down the API for other paying users.
- **Controls Cloud & Downstream API Costs:** Caps runaway autoscaling bills, bandwidth spikes, and expensive third-party API/LLM calls triggered by excessive requests.
- **Enables Tiered API Plans & Fair Usage:** Lets public API providers cleanly offer different rate quotas across Free, Pro, and Enterprise developer tiers.

---

## Architecture

```
rateguard/
├── package.json                          # Root convenience scripts
├── vercel.json                           # Vercel Services config (Vite frontend + Express API)
├── README.md
├── backend/
│   ├── package.json
│   └── src/
│       ├── app.js                        # Express app, CORS, JSON parsing, error middleware
│       ├── server.js                     # HTTP entry point (port 5000)
│       ├── benchmarkCli.js               # CLI runner for empirical benchmarks
│       ├── algorithms/
│       │   ├── FixedWindowCounter.js     # O(1) time / O(1) space
│       │   ├── SlidingWindowCounter.js   # O(1) time / O(1) space (weighted approximation)
│       │   ├── TokenBucket.js            # O(1) time / O(1) space (continuous lazy refill)
│       │   ├── NaiveSlidingWindowLog.js  # O(N) time / O(N) space baseline for benchmarks
│       │   └── index.js
│       ├── services/
│       │   ├── SimulationService.js      # Isolated manual simulation engine + simulated clock
│       │   ├── BoundaryDemoService.js    # Generates boundary-straddling bursts on fresh instances
│       │   └── BenchmarkService.js       # Runs >=1,000 boundary-clustered requests via hrtime
│       ├── controllers/
│       │   ├── simulationController.js
│       │   ├── boundaryDemoController.js
│       │   └── benchmarkController.js
│       ├── routes/
│       │   ├── simulateRoutes.js
│       │   ├── boundaryDemoRoutes.js
│       │   ├── benchmarkRoutes.js
│       │   └── healthRoutes.js
│       └── utils/
│           └── validation.js             # Input and configuration validation
│   └── tests/
│       ├── FixedWindowCounter.test.js
│       ├── SlidingWindowCounter.test.js
│       ├── TokenBucket.test.js
│       ├── api.test.js
│       └── benchmarkAndBoundary.test.js
└── frontend/
    ├── package.json
    ├── vite.config.js                    # Proxies /api/* to http://127.0.0.1:5000
    └── src/
        ├── App.jsx
        ├── api/client.js                 # REST API client
        ├── components/
        │   ├── Layout.jsx                # Desktop sidebar + responsive mobile navigation
        │   ├── StatusBadge.jsx           # Consistent ALLOWED / BLOCKED badges
        │   ├── SummaryCard.jsx
        │   └── TooltipInfo.jsx
        └── pages/
            ├── OverviewPage.jsx          # 4 KPI cards, charts, beginner quick-start
            ├── ManualSimulatorPage.jsx   # Interactive simulator + history table
            ├── AlgorithmComparisonPage.jsx
            ├── BoundaryBurstPage.jsx     # Interactive 2x burst demonstration
            ├── BenchmarkPage.jsx         # Live benchmark runner + Recharts visualizations
            └── AlgorithmExplanationPage.jsx
```

---

## Algorithm Explanations & Complexity

### 1. Fixed Window Counter
- **How it works:** Divides time into fixed intervals (`[0, 10s)`, `[10s, 20s)`, ...). Each API key tracks `{ count, windowStartMs }`. When a request arrives in a new window, `count` resets to `0`.
- **Weakness:** If 5 requests arrive at `t = 9.8s` and 5 more arrive at `t = 10.1s`, all 10 are allowed within 0.3 seconds (**2× boundary burst**).
- **Complexity:** `O(1)` time per request, `O(1)` space per client.

### 2. Sliding Window Counter
- **How it works:** Tracks `{ previousCount, currentCount, currentWindowStartMs }` per API key and computes a weighted estimate:
  ```
  Estimated Requests = Previous Window Count × (1 - elapsed / windowDuration) + Current Window Count
  ```
  A request is allowed only if `Estimated Requests < limit`.
- **Note:** This is an **approximation** of a true sliding-window log (it assumes requests in the previous window were distributed evenly), trading minor estimation error for constant memory.
- **Complexity:** `O(1)` time per request, `O(1)` space per client.

### 3. Token Bucket
- **How it works:** Each API key starts with a bucket full of `capacity` tokens. Whenever a request arrives, tokens are **lazily refilled** based on elapsed time (`(elapsedMs / 1000) * refillRatePerSecond`), capped at `capacity`. Each allowed request consumes `1` token.
- **Strength:** Allows **controlled bursts** up to `capacity` while enforcing a steady long-term average rate.
- **Complexity:** `O(1)` time per request, `O(1)` space per client.

### 4. Naive Sliding Window Log (Benchmark Baseline)
- **How it works:** Stores every allowed request timestamp in an array and scans the array linearly on every incoming request to count timestamps within `(now - windowSizeMs, now]`.
- **Complexity:** `O(N)` time per request, `O(N)` space per client.

| Algorithm | Time Complexity | Space Complexity | Boundary Burst Handling |
| :--- | :--- | :--- | :--- |
| **Fixed Window Counter** | `O(1)` | `O(1)` per client | Vulnerable (up to 2× limit) |
| **Sliding Window Counter** | `O(1)` | `O(1)` per client | Smooths boundary bursts |
| **Token Bucket** | `O(1)` | `O(1)` per client | Controlled bursts up to capacity |
| **Naive Window Log** | `O(N)` | `O(N)` per client | Exact rolling window |

---

## API Documentation

- **Production Base URL:** `https://rateguard-simulator.vercel.app/api`
- **Local Development Base URL:** `http://localhost:5000/api` (proxied at `/api` by Vite in development)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check (`{ status: "ok", service: "RateGuard API" }`) |
| `GET` | `/api/simulate/state?apiKey=CLIENT_A` | Fetch current simulated clock, config, per-algorithm states, stats, and history |
| `PUT` | `/api/simulate/config` | Update simulator config (`limit`, `windowSizeSeconds`, `bucketCapacity`, `refillRatePerSecond`) |
| `POST` | `/api/simulate/request` | Process 1 request at `currentTimeMs` through all 3 algorithms (`{ apiKey, config? }`) |
| `POST` | `/api/simulate/batch` | Process `count` (1–200) requests (`{ apiKey, count, intervalMs?, config? }`) |
| `POST` | `/api/simulate/advance-time` | Advance simulated clock (`{ deltaSeconds }` or `{ deltaMs }`, plus optional `apiKey`) |
| `POST` | `/api/simulate/reset` | Reset all algorithm states, simulated clock, stats, and request history |
| `POST` | `/api/boundary-demo/run` | Execute an isolated boundary-burst scenario (`{ limit?, windowSizeSeconds? }`) |
| `POST` | `/api/benchmark/run` | Run live benchmark on `totalRequests` (1,000–25,000) boundary-clustered requests |

Invalid inputs return `400 Bad Request` with a descriptive `{ "error": "..." }` message.

---

## Installation and Setup

### Prerequisites
- Node.js v20+ (verified with Node v24.21.0 and npm 11.19.0)

### 1. Install Dependencies
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Run Backend & Frontend in Development
Open two terminals from the repository root:

Terminal 1 (Express Backend on port 5000):
```bash
npm run dev:backend
```

Terminal 2 (React + Vite Frontend on port 5173):
```bash
npm run dev:frontend
```

Then open `http://localhost:5173` in your browser.

---

## How to Run Tests

Backend unit, API integration, boundary burst, and benchmark tests use Node's built-in `node:test` runner:
```bash
npm test --prefix backend
# or from root:
npm run test:backend
```

Production frontend build check:
```bash
npm run build:frontend
```

---

## How to Run Benchmarks

Run via the UI on the **Benchmark Results** page, or directly from the terminal:

```bash
# Default: 2,000 boundary-clustered requests, limit 10 req / 10s
npm --prefix backend run benchmark

# Custom: 10,000 requests, limit 10 req / 10s
node backend/src/benchmarkCli.js 10000 10 10
```

---

## Actual Benchmark Results

Measured locally on Node.js `v24.21.0` using `process.hrtime.bigint()` against identical boundary-clustered request datasets. *(Microbenchmark timings vary based on CPU speed, V8 JIT warmup, and system load.)*

### Run 1: 2,000 Boundary-Clustered Requests (Limit: 10 req / 10s)

| Algorithm | Allowed | Blocked | Max Rolling Admitted | Burst Excess | Total Time (ms) | Avg / Req (µs) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Fixed Window Counter** | 1,010 | 990 | 20 | +10 | 2.2963 | 1.1482 |
| **Sliding Window Counter** | 1,001 | 999 | 11 | +1 | 3.8827 | 1.9413 |
| **Token Bucket** | 1,000 | 1,000 | 10 | +0 | 2.1827 | 1.0914 |
| **Naive Window Log (Baseline)** | 1,000 | 1,000 | 10 | +0 | 2.8543 | 1.4271 |

### Run 2: 10,000 Boundary-Clustered Requests (Limit: 10 req / 10s)

| Algorithm | Allowed | Blocked | Max Rolling Admitted | Burst Excess | Total Time (ms) | Avg / Req (µs) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Fixed Window Counter** | 5,010 | 4,990 | 20 | +10 | 3.9627 | 0.3963 |
| **Sliding Window Counter** | 5,001 | 4,999 | 11 | +1 | 4.4211 | 0.4421 |
| **Token Bucket** | 5,000 | 5,000 | 10 | +0 | 3.8487 | 0.3849 |
| **Naive Window Log (Baseline)** | 5,000 | 5,000 | 10 | +0 | 27.5628 | 2.7563 |

**Key Observations:**
1. **Boundary Burst:** Fixed Window Counter consistently admits **20 requests** inside a 10-second rolling window when the configured limit is **10** (+100% burst excess). Sliding Window Counter reduces this to **11** (+1), and Token Bucket strictly caps rolling admission at **10**.
2. **Scalability:** At 10,000 requests, the `O(N)` Naive Window Log baseline takes **~7× longer** (`27.56 ms`) than the `O(1)` algorithms (`3.85–4.42 ms`) because scanning past timestamps grows linearly with history length.

---

## Application Views (UI Overview)

Once opened at **https://rateguard-simulator.vercel.app** (or locally at `http://localhost:5173`), the dashboard provides six views via a responsive sidebar:
1. **Overview** – Four KPI summary cards, *How to use this simulator* guide, *Requests Over Time* line chart, *Allowed vs. Blocked* bar chart, and live comparison table.
2. **Manual Simulator** – API key selector/custom key creator, live policy controls, `Send Request` / `Send 5` / `Send 10` / `Reset`, simulated time advancement (`+1s`, `+2s`, `+5s`, `+10s`, `+Custom`), three side-by-side status cards, and a real-time request history table.
3. **Algorithm Comparison** – Live session comparison chart, allowance percentage bars, and an 8-row architectural trade-off matrix.
4. **Boundary Burst Demo** – Interactive generator placing bursts immediately before and after a window boundary with visual timelines and rolling-window peak counters.
5. **Benchmark Results** – Configurable `1,000–25,000` request benchmark runner with execution time, allow/block, and rolling-window charts.
6. **Algorithm Explanation** – Beginner-friendly walkthroughs with an interactive Sliding Window weight slider and an interactive Token Bucket visualizer.

---

## Deployment

RateGuard is deployed on **Vercel** using [vercel.json](vercel.json) (**Vercel Services**, in Beta), serving the Vite React SPA at `/` and routing `/api/*` to the Express backend on Node.js Fluid Compute:

- **Live Production URL:** https://rateguard-simulator.vercel.app

---

## Design Decisions

- **Simulated Clock (`currentTimeMs`) instead of `setTimeout`:** Lets users test 10-second windows, partial token refills, and multi-minute jumps instantaneously and deterministically.
- **Strict State Isolation:** `SimulationService` (manual simulator), `BoundaryDemoService`, and `BenchmarkService` each instantiate separate rate-limiter objects so running benchmarks or demos never pollutes manual simulator counters.
- **Epoch/Origin-Aligned Windows:** Fixed and Sliding Window boundaries align to multiples of `windowSizeMs` (`Math.floor(timestampMs / windowSizeMs) * windowSizeMs`), making window transitions deterministic and easy to inspect.
- **Pure Arithmetic in Hot Paths:** `SlidingWindowCounter` and `TokenBucket` avoid string-formatting allocations (`toFixed`) inside `allowRequest` so microbenchmarks accurately reflect `O(1)` arithmetic performance.

---

## Limitations & Trade-Offs

- **Single-Node In-Memory Storage:** Uses JavaScript `Map` instances rather than Redis or a database. State resets when the backend restarts and is not shared across multiple server instances (in production, Redis + Lua scripts provide atomic distributed state).
- **Sliding Window Approximation:** Sliding Window Counter assumes uniform traffic across the previous fixed window. Under extreme clustering at the very end of the previous window, it can allow 1 extra request near the boundary (as shown in the benchmark: 11 vs. 10).
- **Single-Tenant Simulator Session:** Designed for educational exploration without authentication or multi-user session separation.

## 📸 Project Screenshots

### 1. Dashboard Overview
![Dashboard Overview](./screenshots/dashboard.jpg)

### 2. Manual Request Simulator
![Manual Request Simulator](./screenshots/manual-simulator.jpg)

### 3. Algorithm Comparison
![Algorithm Comparison](./screenshots/algorithm-comparison.jpg)

### 4. Boundary Burst Demonstration
![Boundary Burst Demonstration](./screenshots/boundary-burst.jpg)

### 5. Benchmark Results
![Benchmark Results](./screenshots/benchmark-results.jpg)

### 6. Algorithm Explanation
![Algorithm Explanation](./screenshots/algorithm-explanation.jpg)
