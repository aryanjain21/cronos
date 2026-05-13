# Chronos – Load Testing Guide

The load test is written for **[k6](https://k6.io/)** — an open-source, scriptable load testing tool.

---

## Prerequisites

| Tool                | Install                           |
| ------------------- | --------------------------------- |
| k6                  | `brew install k6` (macOS)         |
| Running Chronos app | `mvn spring-boot:run` (port 8081) |
| Running PostgreSQL  | `brew services start postgresql`  |

Verify k6 is available:

```bash
k6 version
```

---

## Quick Start

```bash
cd chronos/backend

# Smoke test – 2 virtual users for 40 seconds
k6 run --env STAGE=smoke load-test.js

# Load test – ramps up to 50 users (default)
k6 run --env STAGE=load load-test.js

# Stress test – pushes to 150 users
k6 run --env STAGE=stress load-test.js
```

---

## What the Script Does — Step by Step

### Per Virtual User (VU) setup — runs once per VU

1. **Register** a unique user account (`loadtest_<runId>_vu<N>@chronos.test`).
   - If the account already exists (HTTP 400) it skips silently — safe for re-runs.
2. **Login** with those credentials and store the JWT token in memory.
   - The token is reused for every iteration of that VU — no re-login overhead.

### Every iteration — the main loop

Each VU executes these 5 groups in order, then pauses for a realistic "think time" of 0.5–1.5 s before repeating.

| #   | Group        | What happens                                                                                                                                                                                             |
| --- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `create_job` | Submits a new job chosen from 7 templates (EMAIL, API_CALL, SHELL_COMMAND, DATA_PROCESSING, DATABASE_MAINTENANCE, LOG_CLEANUP, CUSTOM). The job is scheduled 60 s in the future. Records the new job ID. |
| 2   | `list_jobs`  | Fetches the first page of the authenticated user's jobs (`GET /jobs?page=0&size=10`). Checks the response contains a `content` array.                                                                    |
| 3   | `get_job`    | Fetches the specific job created in step 1 by ID. Verifies the returned ID matches.                                                                                                                      |
| 4   | `cancel_job` | Sends a cancel request for the job. Accepts HTTP 200 (cancelled) or 400 (already completed/running) as success — both are valid races.                                                                   |
| 5   | `delete_job` | Deletes the job. Confirms HTTP 200.                                                                                                                                                                      |

---

## Load Stages Explained

### Smoke (`STAGE=smoke`)

```
10 s → ramp up to 2 VUs
20 s → hold at 2 VUs
10 s → ramp down to 0
```

Use this to verify the test script itself works and the app starts up correctly. Takes ~40 seconds.

### Load (`STAGE=load`) — default

```
30 s → ramp up to  20 VUs
 2 m → hold at    20 VUs  (normal load)
30 s → spike to   50 VUs
 1 m → hold at    50 VUs  (peak load)
30 s → ramp down to 0
```

Simulates a realistic production traffic pattern with a spike. Takes ~5 minutes.

### Stress (`STAGE=stress`)

```
30 s → ramp to  50 VUs
 1 m → ramp to 100 VUs
 1 m → ramp to 150 VUs
30 s → ramp down to 0
```

Finds the breaking point of the system. Takes ~3 minutes.

---

## Pass / Fail Thresholds

The test **fails** automatically if any threshold is breached:

| Threshold                   | Limit     | Meaning                                        |
| --------------------------- | --------- | ---------------------------------------------- |
| `http_req_duration p(95)`   | < 2000 ms | 95% of all HTTP calls complete within 2 s      |
| `http_req_failed rate`      | < 5%      | Fewer than 5% of requests return an HTTP error |
| `job_create_duration p(95)` | < 1500 ms | Job creation is fast                           |
| `auth_duration p(95)`       | < 1000 ms | Register/login completes within 1 s            |

---

## Custom Metrics

These are tracked in addition to k6's built-in metrics:

| Metric                | Type    | Description                              |
| --------------------- | ------- | ---------------------------------------- |
| `job_create_duration` | Trend   | Time (ms) for each job creation request  |
| `auth_duration`       | Trend   | Time (ms) for register + login           |
| `jobs_created_total`  | Counter | Total jobs successfully created          |
| `job_create_errors`   | Counter | Number of failed job creation attempts   |
| `auth_errors`         | Counter | Number of failed register/login attempts |
| `success_rate`        | Rate    | Proportion of all checks that passed     |

---

## Environment Variables

| Variable   | Default                     | Description                                           |
| ---------- | --------------------------- | ----------------------------------------------------- |
| `STAGE`    | `load`                      | Which stage profile to use: `smoke`, `load`, `stress` |
| `BASE_URL` | `http://localhost:8081/api` | Target server URL                                     |

### Examples

```bash
# Test a staging server
k6 run --env BASE_URL=http://staging.example.com/api --env STAGE=load load-test.js

# Custom VU/duration override (ignores STAGES)
k6 run --vus 50 --duration 2m load-test.js

# Output results to a JSON file
k6 run --out json=results.json --env STAGE=smoke load-test.js
```

---

## Reading the Output

After the test completes, a summary is printed and `load-test-summary.json` is written to the current directory.

```
╔══════════════════════════════════════════════════════╗
║         CHRONOS JOB SCHEDULER – LOAD TEST REPORT     ║
╠══════════════════════════════════════════════════════╣
║  Stage              : load                           ║
║  Base URL           : http://localhost:8081/api      ║
╠══════════════════════════════════════════════════════╣
║  HTTP p95 latency   : 312 ms                         ║
║  HTTP p99 latency   : 843 ms                         ║
║  Job create p95     : 287 ms                         ║
║  Auth p95           : 154 ms                         ║
╠══════════════════════════════════════════════════════╣
║  Jobs created       : 1420                           ║
║  Job create errors  : 0                              ║
║  Auth errors        : 0                              ║
║  HTTP error rate    : 0.0%                           ║
║  Overall success    : 99.8%                          ║
╚══════════════════════════════════════════════════════╝
```

---

## Concurrent Job Execution Test

Tests whether the scheduler truly fires multiple jobs at the **same time** — all in parallel.

### What the test does

1. Registers/logs in a test user.
2. Creates **N jobs** all with the **identical `scheduledTime`** (default: 90 s from now).
3. Waits silently, polling every 5 s.
4. Once all jobs have an execution record, prints a result table showing each job's status and `startedAt` timestamp.
5. Passes if all N jobs were fired, fails if any were skipped.

### Prerequisites

```bash
# macOS
brew install jq        # JSON parser used by the script
```

### Run it

```bash
cd chronos/backend

# Default: 10 jobs, scheduled 90 s from now
./concurrent-test.sh

# 20 jobs
JOB_COUNT=20 ./concurrent-test.sh

# 5 jobs scheduled in 60 s (useful for quick checks)
JOB_COUNT=5 DELAY_SECONDS=60 ./concurrent-test.sh

# Against a remote server
BASE_URL=http://myserver:8081/api JOB_COUNT=15 ./concurrent-test.sh
```

### Reading the output

```
════════════════════════════════════════════════════════
   RESULTS
════════════════════════════════════════════════════════
  ✓ Job 42  status=SUCCESS  started=2026-04-19T12:00:30  duration=312ms
  ✓ Job 43  status=SUCCESS  started=2026-04-19T12:00:30  duration=287ms
  ✓ Job 44  status=SUCCESS  started=2026-04-19T12:00:31  duration=401ms
  ...
════════════════════════════════════════════════════════
   Total jobs   : 10
   Succeeded    : 10
   Failed       : 0
   Still running: 0
   Not started  : 0
════════════════════════════════════════════════════════
[PASS]  All 10 jobs were fired by the scheduler at the same time.
```

The `started` timestamps should all fall within a second or two of each other — that confirms true concurrency.

### What "Not started: N" means

If some jobs are not started it means the **Quartz thread pool is exhausted**. The default pool has 10 threads. If you run more concurrent jobs than threads, the excess jobs queue and fire one-by-one.

Fix: increase `threadCount` in `src/main/resources/application.yml`:

```yaml
spring:
  quartz:
    properties:
      org:
        quartz:
          threadPool:
            threadCount: 20 # raise to match your JOB_COUNT
```

---

## Troubleshooting

**`ERRO[0000] GoError: dial tcp [::1]:8081: connect: connection refused`**
The Spring Boot app is not running. Start it first:

```bash
JAVA_HOME=/Users/techverito/Library/Java/JavaVirtualMachines/corretto-21.0.4/Contents/Home \
  PATH=$JAVA_HOME/bin:$PATH \
  mvn spring-boot:run
```

**High error rate on `create_job`**
Check application logs at `logs/chronos-scheduler.log`. Common cause: database connection pool exhausted under high concurrency — increase HikariCP pool size in `application.yml`.

**Auth errors on re-run**
The script generates a unique `RUN_ID = Date.now()` per run, so usernames are unique across runs and collisions are impossible.
