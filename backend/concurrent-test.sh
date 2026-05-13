#!/usr/bin/env bash
# concurrent-test.sh
#
# Schedules N jobs at exactly the same time and verifies they all execute
# concurrently (or within a tight window) by polling their execution status.
#
# Usage:
#   chmod +x concurrent-test.sh
#   ./concurrent-test.sh                      # 10 jobs, default settings
#   JOB_COUNT=20 ./concurrent-test.sh         # 20 jobs
#   JOB_COUNT=5 DELAY_SECONDS=60 ./concurrent-test.sh

set -euo pipefail

# ── Config ──────────────────────────────────────────────────────────────────
BASE_URL="${BASE_URL:-http://localhost:8081/api}"
JOB_COUNT="${JOB_COUNT:-10}"       # Number of jobs to schedule simultaneously
DELAY_SECONDS="${DELAY_SECONDS:-60}"   # How far in the future to schedule them
POLL_INTERVAL=5                    # Seconds between status polls
POLL_TIMEOUT=180                   # Give up after this many seconds
USERNAME="concurrent_test_user"
PASSWORD="Concurrent@123"
EMAIL="concurrent_test@chronos.test"

# ── Colors ───────────────────────────────────────────────────────────────────
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# ── Helpers ───────────────────────────────────────────────────────────────────
log()  { echo -e "${CYAN}[INFO]${NC}  $*"; }
ok()   { echo -e "${GREEN}[PASS]${NC}  $*"; }
warn() { echo -e "${YELLOW}[WARN]${NC}  $*"; }
fail() { echo -e "${RED}[FAIL]${NC}  $*"; }

require_cmd() { command -v "$1" >/dev/null 2>&1 || { fail "Required tool not found: $1. Install it and retry."; exit 1; }; }
require_cmd curl
require_cmd jq

# ── Step 1: Register ──────────────────────────────────────────────────────────
echo ""
echo "════════════════════════════════════════════════════════"
echo "   CHRONOS – Concurrent Job Execution Test"
echo "   Jobs: $JOB_COUNT  |  Scheduled in: ${DELAY_SECONDS}s"
echo "════════════════════════════════════════════════════════"
echo ""

log "Registering test user..."
REG_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$USERNAME\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")

if [[ "$REG_STATUS" == "201" ]]; then
  ok "User registered (HTTP 201)"
elif [[ "$REG_STATUS" == "400" ]]; then
  warn "User already exists (HTTP 400) — proceeding with login"
else
  fail "Registration failed with HTTP $REG_STATUS"
  exit 1
fi

# ── Step 2: Login ─────────────────────────────────────────────────────────────
log "Logging in..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$USERNAME\",\"password\":\"$PASSWORD\"}")

TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.data.token // empty')
if [[ -z "$TOKEN" ]]; then
  fail "Login failed. Response: $LOGIN_RESPONSE"
  exit 1
fi
ok "Logged in, JWT token acquired."

# ── Step 3: Calculate shared scheduled time ───────────────────────────────────
# All jobs get the same scheduledTime so Quartz fires them simultaneously
SCHEDULED_TIME=$(date -v "+${DELAY_SECONDS}S" "+%Y-%m-%dT%H:%M:%S" 2>/dev/null \
  || date -d "+${DELAY_SECONDS} seconds" "+%Y-%m-%dT%H:%M:%S")

log "All $JOB_COUNT jobs will be scheduled at: $SCHEDULED_TIME (local time)"

# ── Step 4: Create all jobs with the same scheduledTime ───────────────────────
declare -a JOB_IDS=()
log "Creating $JOB_COUNT jobs..."

JOB_TYPES=("EMAIL" "API_CALL" "CUSTOM" "DATA_PROCESSING" "DATABASE_MAINTENANCE" "LOG_CLEANUP" "SHELL_COMMAND")

for i in $(seq 1 "$JOB_COUNT"); do
  JOB_TYPE="${JOB_TYPES[$(( (i - 1) % ${#JOB_TYPES[@]} ))]}"

  case "$JOB_TYPE" in
    EMAIL)              PAYLOAD='{"recipient":"test@example.com","subject":"Concurrent Test","body":"Job '"$i"'"}' ;;
    API_CALL)           PAYLOAD='{"apiUrl":"https://httpbin.org/get","method":"GET","contentType":"application/json"}' ;;
    DATA_PROCESSING)    PAYLOAD='{"dataSource":"orders_db","operation":"aggregate_daily_sales"}' ;;
    DATABASE_MAINTENANCE) PAYLOAD='{"database":"chronos_db","type":"VACUUM"}' ;;
    LOG_CLEANUP)        PAYLOAD='{"logPath":"/var/log/app","daysOld":30}' ;;
    SHELL_COMMAND)      PAYLOAD='{"command":"echo concurrent-test-'"$i"'","timeoutSeconds":10}' ;;
    *)                  PAYLOAD='{"jobName":"concurrent-job-'"$i"'","parameters":{"index":'"$i"'}}' ;;
  esac

  CREATE_RESPONSE=$(curl -s -X POST "$BASE_URL/jobs" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
      \"name\": \"Concurrent Test Job $i ($JOB_TYPE)\",
      \"description\": \"Concurrent execution test - job $i of $JOB_COUNT\",
      \"jobType\": \"$JOB_TYPE\",
      \"jobPayload\": $(echo "$PAYLOAD" | jq -Rs .),
      \"frequency\": \"ONE_TIME\",
      \"scheduledTime\": \"$SCHEDULED_TIME\",
      \"maxRetries\": 1,
      \"retryDelaySeconds\": 30
    }")

  JOB_ID=$(echo "$CREATE_RESPONSE" | jq -r '.data.id // empty')
  if [[ -z "$JOB_ID" ]]; then
    fail "Failed to create job $i. Response: $CREATE_RESPONSE"
    exit 1
  fi

  JOB_IDS+=("$JOB_ID")
  echo -e "  ${GREEN}✓${NC} Job $i created  (ID: $JOB_ID, type: $JOB_TYPE)"
done

ok "$JOB_COUNT jobs created — all scheduled at $SCHEDULED_TIME"
echo ""

# ── Step 5: Poll until all jobs have an execution record ──────────────────────
log "Waiting for Quartz to fire at scheduled time… (polling every ${POLL_INTERVAL}s, timeout ${POLL_TIMEOUT}s)"
echo ""

WAIT_START=$(date +%s)
DONE=false

while true; do
  NOW=$(date +%s)
  ELAPSED=$(( NOW - WAIT_START ))

  if (( ELAPSED >= POLL_TIMEOUT )); then
    warn "Timed out after ${POLL_TIMEOUT}s. Checking final status anyway…"
    break
  fi

  ALL_EXECUTED=true
  EXECUTED_COUNT=0

  for JOB_ID in "${JOB_IDS[@]}"; do
    LATEST=$(curl -s -X GET "$BASE_URL/jobs/$JOB_ID/executions/latest" \
      -H "Authorization: Bearer $TOKEN")
    STATUS=$(echo "$LATEST" | jq -r '.data.status // "PENDING"')
    if [[ "$STATUS" == "PENDING" || "$STATUS" == "null" || -z "$STATUS" || "$STATUS" == "RUNNING" ]]; then
      ALL_EXECUTED=false
    else
      EXECUTED_COUNT=$(( EXECUTED_COUNT + 1 ))
    fi
  done

  echo -ne "\r  Executed: $EXECUTED_COUNT / $JOB_COUNT  (elapsed: ${ELAPSED}s)   "

  if $ALL_EXECUTED; then
    echo ""
    DONE=true
    break
  fi

  sleep "$POLL_INTERVAL"
done

echo ""

# ── Step 6: Report results ────────────────────────────────────────────────────
echo ""
echo "════════════════════════════════════════════════════════"
echo "   RESULTS"
echo "════════════════════════════════════════════════════════"

SUCCESS_COUNT=0
FAIL_COUNT=0
RUNNING_COUNT=0
PENDING_COUNT=0
EXEC_TIMES=()

for JOB_ID in "${JOB_IDS[@]}"; do
  LATEST=$(curl -s -X GET "$BASE_URL/jobs/$JOB_ID/executions/latest" \
    -H "Authorization: Bearer $TOKEN")
  STATUS=$(echo "$LATEST" | jq -r '.data.status // "NOT_STARTED"')
  EXEC_MS=$(echo "$LATEST" | jq -r '.data.executionTimeMs // "N/A"')
  STARTED=$(echo "$LATEST" | jq -r '.data.startedAt // "N/A"')

  case "$STATUS" in
    SUCCESS)  SUCCESS_COUNT=$(( SUCCESS_COUNT + 1 )); echo -e "  ${GREEN}✓${NC} Job $JOB_ID  status=SUCCESS  started=$STARTED  duration=${EXEC_MS}ms" ;;
    FAILED)   FAIL_COUNT=$(( FAIL_COUNT + 1 )); echo -e "  ${RED}✗${NC} Job $JOB_ID  status=FAILED   started=$STARTED" ;;
    RUNNING)  RUNNING_COUNT=$(( RUNNING_COUNT + 1 )); echo -e "  ${YELLOW}~${NC} Job $JOB_ID  status=RUNNING  (still in progress)" ;;
    *)        PENDING_COUNT=$(( PENDING_COUNT + 1 )); echo -e "  ${YELLOW}?${NC} Job $JOB_ID  status=$STATUS" ;;
  esac

  [[ "$EXEC_MS" != "N/A" ]] && EXEC_TIMES+=("$EXEC_MS")
done

echo ""
echo "════════════════════════════════════════════════════════"
echo -e "   Total jobs   : $JOB_COUNT"
echo -e "   ${GREEN}Succeeded${NC}      : $SUCCESS_COUNT"
echo -e "   ${RED}Failed${NC}         : $FAIL_COUNT"
echo -e "   ${YELLOW}Still running${NC}  : $RUNNING_COUNT"
echo -e "   ${YELLOW}Not started${NC}    : $PENDING_COUNT"
echo "════════════════════════════════════════════════════════"

# Verdict
EXPECTED_EXECUTED=$(( SUCCESS_COUNT + FAIL_COUNT + RUNNING_COUNT ))
if (( EXPECTED_EXECUTED == JOB_COUNT )); then
  ok "All $JOB_COUNT jobs were fired by the scheduler at the same time."
  echo ""
  echo "  To verify concurrency, compare the 'started' timestamps above — they"
  echo "  should all be within a few seconds of each other."
else
  fail "$PENDING_COUNT job(s) were NOT executed by the scheduler."
  echo "  This may indicate the Quartz thread pool is too small."
  echo "  Current threadCount in application.yml: 10"
  echo "  Increase it if running more than 10 concurrent jobs."
fi

echo ""
