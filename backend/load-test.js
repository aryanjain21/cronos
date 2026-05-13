/**
 * Chronos Job Scheduler – k6 Load Test
 *
 * Covers:
 *   - Auth: register + login
 *   - Job lifecycle: create → list → get → cancel → delete
 *   - All supported job types: EMAIL, API_CALL, DATA_PROCESSING,
 *     DATABASE_MAINTENANCE, LOG_CLEANUP, CUSTOM, SHELL_COMMAND
 *   - Three load stages: ramp-up → sustained → ramp-down
 *
 * Install k6:  brew install k6
 * Run smoke:   k6 run --env STAGE=smoke   load-test.js
 * Run load:    k6 run --env STAGE=load    load-test.js
 * Run stress:  k6 run --env STAGE=stress  load-test.js
 * Run custom:  k6 run --vus 50 --duration 2m load-test.js
 *
 * Override base URL:
 *   k6 run --env BASE_URL=http://myserver:8080 load-test.js
 */

import http from "k6/http";
import { check, group, sleep } from "k6";
import { Counter, Rate, Trend } from "k6/metrics";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const BASE_URL = __ENV.BASE_URL || "http://localhost:8081/api";

// Unique suffix per test run so users don't collide across runs
const RUN_ID = Date.now();

// Each VU gets its own user account
function userEmail(vuId) {
  return `loadtest_${RUN_ID}_vu${vuId}@chronos.test`;
}
const PASSWORD = "LoadTest@123";

// ---------------------------------------------------------------------------
// Load stages
// ---------------------------------------------------------------------------

const STAGES = {
  smoke: [
    { duration: "10s", target: 2 },
    { duration: "20s", target: 2 },
    { duration: "10s", target: 0 },
  ],
  load: [
    { duration: "30s", target: 20 }, // ramp-up
    { duration: "2m", target: 20 }, // sustained
    { duration: "30s", target: 50 }, // spike
    { duration: "1m", target: 50 }, // hold spike
    { duration: "30s", target: 0 }, // ramp-down
  ],
  stress: [
    { duration: "30s", target: 50 },
    { duration: "1m", target: 100 },
    { duration: "1m", target: 150 },
    { duration: "30s", target: 0 },
  ],
};

const stage = __ENV.STAGE || "load";

export const options = {
  stages: STAGES[stage] || STAGES.load,
  thresholds: {
    // 95th percentile response time under 2 s
    http_req_duration: ["p(95)<2000"],
    // Overall error rate under 5 %
    http_req_failed: ["rate<0.05"],
    // Job creation must be fast
    job_create_duration: ["p(95)<1500"],
    // Auth endpoints must be fast
    auth_duration: ["p(95)<1000"],
  },
};

// ---------------------------------------------------------------------------
// Custom metrics
// ---------------------------------------------------------------------------

const jobCreateDuration = new Trend("job_create_duration", true);
const authDuration = new Trend("auth_duration", true);
const jobsCreated = new Counter("jobs_created_total");
const jobCreateErrors = new Counter("job_create_errors");
const authErrors = new Counter("auth_errors");
const successRate = new Rate("success_rate");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function post(url, body, headers) {
  return http.post(`${BASE_URL}${url}`, JSON.stringify(body), {
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function authGet(url, token) {
  return http.get(`${BASE_URL}${url}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

function authPost(url, body, token) {
  return http.post(`${BASE_URL}${url}`, JSON.stringify(body), {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
}

function authDel(url, token) {
  return http.del(`${BASE_URL}${url}`, null, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

// ---------------------------------------------------------------------------
// Job payload templates – one per supported job type
// ---------------------------------------------------------------------------

const JOB_TEMPLATES = [
  {
    name: "Load-Test Email Job",
    jobType: "EMAIL",
    frequency: "ONE_TIME",
    jobPayload: JSON.stringify({
      recipient: "recipient@example.com",
      subject: "Load Test Email",
      body: "This is a load test email from Chronos scheduler.",
    }),
  },
  {
    name: "Load-Test API Call Job",
    jobType: "API_CALL",
    frequency: "ONE_TIME",
    jobPayload: JSON.stringify({
      apiUrl: "https://httpbin.org/get",
      method: "GET",
      contentType: "application/json",
    }),
  },
  {
    name: "Load-Test Shell Command Job",
    jobType: "SHELL_COMMAND",
    frequency: "ONE_TIME",
    jobPayload: JSON.stringify({
      command: "echo Chronos load test",
      timeoutSeconds: 10,
    }),
  },
  {
    name: "Load-Test Data Processing Job",
    jobType: "DATA_PROCESSING",
    frequency: "DAILY",
    cronExpression: null,
    jobPayload: JSON.stringify({
      dataSource: "orders_db",
      operation: "aggregate_daily_sales",
    }),
  },
  {
    name: "Load-Test DB Maintenance Job",
    jobType: "DATABASE_MAINTENANCE",
    frequency: "WEEKLY",
    jobPayload: JSON.stringify({
      database: "chronos_db",
      type: "VACUUM",
    }),
  },
  {
    name: "Load-Test Log Cleanup Job",
    jobType: "LOG_CLEANUP",
    frequency: "DAILY",
    jobPayload: JSON.stringify({
      logPath: "/var/log/app",
      daysOld: 30,
    }),
  },
  {
    name: "Load-Test Custom Job",
    jobType: "CUSTOM",
    frequency: "ONE_TIME",
    jobPayload: JSON.stringify({
      jobName: "nightly-report",
      parameters: { reportType: "summary", format: "pdf" },
    }),
  },
];

// Pick a random job template on each iteration
function randomTemplate(vuId, iter) {
  const tpl = JOB_TEMPLATES[(vuId * 7 + iter) % JOB_TEMPLATES.length];
  return {
    ...tpl,
    name: `${tpl.name} VU${vuId}-iter${iter}`,
    scheduledTime: new Date(Date.now() + 60_000).toISOString(),
    maxRetries: 3,
    retryDelaySeconds: 30,
  };
}

// ---------------------------------------------------------------------------
// Per-VU setup: register + login once, reuse token for all iterations
// ---------------------------------------------------------------------------

// k6 VU state persists across iterations within a VU
let token = null;
let registeredVuId = null;

function ensureAuth() {
  if (token) return token;

  const vuId = __VU;
  registeredVuId = vuId;

  const email = userEmail(vuId);

  // Register (may already exist on re-runs – ignore 400)
  const regStart = Date.now();
  const regRes = post("/auth/register", {
    username: `loadtest_${RUN_ID}_vu${vuId}`,
    email,
    password: PASSWORD,
  });
  authDuration.add(Date.now() - regStart);

  const regOk = regRes.status === 201 || regRes.status === 400; // 400 = already registered
  if (!regOk) {
    authErrors.add(1);
    console.error(`VU${vuId} register failed: ${regRes.status} ${regRes.body}`);
  }

  // Login
  const loginStart = Date.now();
  const loginRes = post("/auth/login", {
    username: `loadtest_${RUN_ID}_vu${vuId}`,
    password: PASSWORD,
  });
  authDuration.add(Date.now() - loginStart);

  const loginOk = check(loginRes, {
    "login status 200": (r) => r.status === 200,
    "login has token": (r) => {
      try {
        return !!JSON.parse(r.body)?.data?.token;
      } catch {
        return false;
      }
    },
  });

  if (!loginOk) {
    authErrors.add(1);
    successRate.add(false);
    console.error(
      `VU${vuId} login failed: ${loginRes.status} ${loginRes.body}`,
    );
    return null;
  }

  successRate.add(true);
  token = JSON.parse(loginRes.body).data.token;
  return token;
}

// ---------------------------------------------------------------------------
// Main iteration
// ---------------------------------------------------------------------------

export default function () {
  const jwt = ensureAuth();
  if (!jwt) {
    sleep(1);
    return;
  }

  const vuId = __VU;
  const iter = __ITER;

  // ── 1. Create a job ───────────────────────────────────────────────────────
  let createdJobId = null;

  group("create_job", () => {
    const payload = randomTemplate(vuId, iter);
    const start = Date.now();
    const res = authPost("/jobs", payload, jwt);
    const elapsed = Date.now() - start;

    jobCreateDuration.add(elapsed);

    const ok = check(res, {
      "create job 201": (r) => r.status === 201,
      "create job has id": (r) => {
        try {
          return !!JSON.parse(r.body)?.data?.id;
        } catch {
          return false;
        }
      },
    });

    if (ok) {
      jobsCreated.add(1);
      successRate.add(true);
      createdJobId = JSON.parse(res.body).data.id;
    } else {
      jobCreateErrors.add(1);
      successRate.add(false);
      console.warn(
        `VU${vuId} create failed [${payload.jobType}]: ${res.status} ${res.body}`,
      );
    }
  });

  sleep(0.5);

  // ── 2. List all jobs ──────────────────────────────────────────────────────
  group("list_jobs", () => {
    const res = authGet("/jobs?page=0&size=10", jwt);
    const ok = check(res, {
      "list jobs 200": (r) => r.status === 200,
      "list has content": (r) => {
        try {
          return Array.isArray(JSON.parse(r.body)?.data?.content);
        } catch {
          return false;
        }
      },
    });
    successRate.add(ok);
  });

  sleep(0.3);

  // ── 3. Get specific job ───────────────────────────────────────────────────
  if (createdJobId) {
    group("get_job", () => {
      const res = authGet(`/jobs/${createdJobId}`, jwt);
      const ok = check(res, {
        "get job 200": (r) => r.status === 200,
        "get job has id": (r) => {
          try {
            return JSON.parse(r.body)?.data?.id === createdJobId;
          } catch {
            return false;
          }
        },
      });
      successRate.add(ok);
    });

    sleep(0.3);

    // ── 4. Cancel job ─────────────────────────────────────────────────────
    group("cancel_job", () => {
      const res = authPost(`/jobs/${createdJobId}/cancel`, {}, jwt);
      // 200 = cancelled, 400 = already completed/running – both acceptable
      const ok = check(res, {
        "cancel accepted": (r) => r.status === 200 || r.status === 400,
      });
      successRate.add(ok);
    });

    sleep(0.3);

    // ── 5. Delete job ─────────────────────────────────────────────────────
    group("delete_job", () => {
      const res = authDel(`/jobs/${createdJobId}`, jwt);
      const ok = check(res, {
        "delete job 200": (r) => r.status === 200,
      });
      successRate.add(ok);
    });
  }

  // Realistic think time between iterations (0.5 – 1.5 s)
  sleep(0.5 + Math.random());
}

// ---------------------------------------------------------------------------
// Summary report – printed after the test
// ---------------------------------------------------------------------------

export function handleSummary(data) {
  const metrics = data.metrics;

  function p(name, pct) {
    const m = metrics[name];
    if (!m) return "N/A";
    const v = m.values[`p(${pct})`];
    return v !== undefined ? `${v.toFixed(0)} ms` : "N/A";
  }

  function rate(name) {
    const m = metrics[name];
    return m ? `${(m.values.rate * 100).toFixed(1)}%` : "N/A";
  }

  function count(name) {
    const m = metrics[name];
    return m ? m.values.count : 0;
  }

  const report = `
╔══════════════════════════════════════════════════════╗
║         CHRONOS JOB SCHEDULER – LOAD TEST REPORT     ║
╠══════════════════════════════════════════════════════╣
║  Stage              : ${stage.padEnd(30)}║
║  Base URL           : ${BASE_URL.padEnd(30)}║
╠══════════════════════════════════════════════════════╣
║  HTTP p95 latency   : ${p("http_req_duration", 95).padEnd(30)}║
║  HTTP p99 latency   : ${p("http_req_duration", 99).padEnd(30)}║
║  Job create p95     : ${p("job_create_duration", 95).padEnd(30)}║
║  Auth p95           : ${p("auth_duration", 95).padEnd(30)}║
╠══════════════════════════════════════════════════════╣
║  Jobs created       : ${String(count("jobs_created_total")).padEnd(30)}║
║  Job create errors  : ${String(count("job_create_errors")).padEnd(30)}║
║  Auth errors        : ${String(count("auth_errors")).padEnd(30)}║
║  HTTP error rate    : ${rate("http_req_failed").padEnd(30)}║
║  Overall success    : ${rate("success_rate").padEnd(30)}║
╚══════════════════════════════════════════════════════╝
`;
  console.log(report);

  return {
    stdout: report,
    "load-test-summary.json": JSON.stringify(data, null, 2),
  };
}
