# System Architecture & Design Documentation

## Table of Contents
1. [High-Level Architecture](#high-level-architecture)
2. [Component Details](#component-details)
3. [Data Model](#data-model)
4. [Job Execution Flow](#job-execution-flow)
5. [Scalability Architecture](#scalability-architecture)
6. [Security Architecture](#security-architecture)

---

## High-Level Architecture

### Microservices Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                              │
│  (Web Browser, Mobile App, Third-party Services)                │
└────────────────────────────┬────────────────────────────────────┘
                             │
                        HTTPS/REST
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                   API GATEWAY LAYER                              │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │ Spring Boot Application (Port 8080)                      │  │
│  │ - Request routing and load balancing                     │  │
│  │ - Authentication (JWT validation)                        │  │
│  │ - Request/Response transformation                        │  │
│  │ - API documentation (Swagger/OpenAPI)                    │  │
│  └───────────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
┌───────▼──────────┐  ┌──────▼─────────┐  ┌─────▼──────────────┐
│  AUTH SERVICE    │  │  JOB SERVICE   │  │ SCHEDULER SERVICE  │
│ - Registration   │  │ - Job CRUD     │  │ - Quartz Manager   │
│ - Login          │  │ - Job Listing  │  │ - Trigger Manager  │
│ - JWT Generation │  │ - Job Status   │  │ - Automatic Retries│
└───────┬──────────┘  └──────┬─────────┘  └────────┬───────────┘
        │                    │                     │
        └────────────────────┼─────────────────────┘
                             │
        ┌────────────────────┴─────────────────┐
        │                                      │
┌───────▼──────────────────┐  ┌──────────────▼──────────┐
│  JPA/Hibernate Layer     │  │  Quartz Scheduler       │
│ - Entity mapping         │  │ - JDBC Job Store        │
│ - Transaction management │  │ - Distributed clustering│
│ - Query optimization     │  │ - Fail-over support     │
└───────┬──────────────────┘  └──────────────┬──────────┘
        │                                    │
        └────────────────────┬───────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                    POSTGRESQL DATABASE                           │
│  ┌──────────┐ ┌───────┐ ┌─────────────┐ ┌──────────────┐       │
│  │ users    │ │ jobs  │ │job_executions│ │ quartz_*    │       │
│  └──────────┘ └───────┘ └─────────────┘ └──────────────┘       │
└────────────────────────────────────────────────────────────────┘
```

---

## Component Details

### 1. API Controllers Layer
**Location:** `com.chronos.api.controller`

```
AuthController
├── POST /auth/register - User registration
├── POST /auth/login - User authentication
└── Returns JWT token

JobController
├── POST /jobs - Create new job
├── GET /jobs - List all jobs (paginated)
├── GET /jobs/{id} - Get job details
├── PUT /jobs/{id} - Update job
├── DELETE /jobs/{id} - Delete job
├── POST /jobs/{id}/cancel - Cancel job
├── POST /jobs/{id}/pause - Pause job
├── POST /jobs/{id}/resume - Resume job
├── GET /jobs/status/{status} - Filter by status
└── GET /jobs/statistics - Get job statistics

JobExecutionController
├── GET /jobs/{id}/executions - Get execution history
├── GET /jobs/{id}/executions/status/{status} - Filter executions
└── GET /jobs/{id}/executions/latest - Latest execution
```

### 2. Service Layer
**Location:** `com.chronos.service`

```
AuthService
├── register(UserRegisterDto) - User registration
└── login(AuthRequestDto) - User authentication

JobService
├── createJob(userId, CreateJobDto) - Create new job
├── getUserJobs(userId, Pageable) - List user jobs
├── getJobById(jobId, userId) - Get job details
├── updateJob(jobId, userId, CreateJobDto) - Update job
├── deleteJob(jobId, userId) - Delete job
├── cancelJob(jobId, userId) - Cancel job
├── pauseJob(jobId, userId) - Pause job
├── resumeJob(jobId, userId) - Resume job
└── getJobStatistics(userId) - Get statistics

JobExecutionService
├── createExecution(Job) - Create execution record
├── markAsRunning(executionId) - Mark as running
├── markAsSuccess(executionId, output) - Mark as successful
├── markAsFailed(executionId, errorMessage) - Mark as failed
├── getExecutionHistory(jobId, Pageable) - Get execution history
└── getLatestExecution(jobId) - Get latest execution

SchedulerService
├── scheduleJob(Job) - Schedule new job
├── rescheduleJob(Job) - Reschedule existing job
├── deleteJob(Job) - Delete from scheduler
├── pauseJob(Job) - Pause job
└── resumeJob(Job) - Resume job
```

### 3. Security Layer
**Location:** `com.chronos.security`

```
JwtTokenProvider
├── generateToken(username, userId) - Generate JWT
├── getUsernameFromToken(token) - Extract username
├── getUserIdFromToken(token) - Extract user ID
└── validateToken(token) - Validate JWT

JwtAuthenticationFilter
├── doFilterInternal(...) - Filter requests
└── extractJwtFromRequest(request) - Extract token from header

CustomUserDetailsService
└── loadUserByUsername(username) - Load user details
```

### 4. Scheduler Layer
**Location:** `com.chronos.scheduler`

```
JobExecutionQuartzJob (extends QuartzJobBean)
├── executeInternal(JobExecutionContext) - Execute job
├── shouldRetry(Job) - Check if should retry
├── retryJob(Job) - Retry failed job
└── calculateNextExecutionTime(Job) - Calculate next execution

JobExecutor
├── execute(jobType, payload) - Route to handler
├── executeEmailJob(payload) - Email handler
├── executeDataProcessingJob(payload) - Data processing handler
├── executeDatabaseMaintenanceJob(payload) - DB maintenance handler
├── executeCustomJob(payload) - Custom handler
├── executeApiCallJob(payload) - API call handler
└── executeLogCleanupJob(payload) - Log cleanup handler
```

### 5. Data Access Layer
**Location:** `com.chronos.domain.repository`

```
UserRepository
├── findByUsername(username) - Find by username
├── findByEmail(email) - Find by email
└── existsByUsername(username) - Check existence

JobRepository
├── findByUser(user, pageable) - List user jobs
├── findByIdAndUser(id, user) - Get with authorization
├── findByUserAndStatus(user, status, pageable) - Filter by status
├── findJobsReadyForExecution(now) - Find jobs to execute
├── findRecurringJobs(user) - List recurring jobs
└── countByUser/countByUserAndStatus - Get counts

JobExecutionRepository
├── findByJob(job, pageable) - List job executions
├── findByJobAndStatus(job, status, pageable) - Filter by status
├── findLatestExecution(job) - Get latest execution
├── countSuccessfulExecutions(job) - Count successes
├── countFailedExecutions(job) - Count failures
└── findExecutionsBetween(startTime, endTime) - Range query
```

---

## Data Model

### Entity Relationship Diagram

```
┌─────────────────────┐
│     USERS           │
├─────────────────────┤
│ id (PK)             │
│ username (UNIQUE)   │
│ email (UNIQUE)      │
│ password (hashed)   │
│ enabled             │
│ created_at          │
│ updated_at          │
└────────────┬────────┘
             │ 1:N
             │
┌────────────▼────────────────────┐
│     JOBS                        │
├─────────────────────────────────┤
│ id (PK)                         │
│ user_id (FK) -> USERS           │
│ name                            │
│ description                     │
│ job_type                        │
│ job_payload (JSON)              │
│ status (ENUM)                   │
│ frequency (ENUM)                │
│ cron_expression                 │
│ scheduled_time                  │
│ next_execution_time             │
│ last_execution_time             │
│ retry_count                     │
│ max_retries                     │
│ retry_delay_seconds             │
│ last_failure_time               │
│ last_failure_reason             │
│ total_executions                │
│ successful_executions           │
│ failed_executions               │
│ created_at                      │
│ updated_at                      │
└────────────┬────────────────────┘
             │ 1:N
             │
┌────────────▼───────────────────┐
│  JOB_EXECUTIONS                │
├────────────────────────────────┤
│ id (PK)                        │
│ job_id (FK) -> JOBS            │
│ status (ENUM)                  │
│ started_at                     │
│ completed_at                   │
│ execution_time_ms              │
│ output                         │
│ error_message                  │
│ retry_attempt                  │
│ is_retried                     │
└────────────────────────────────┘
```

### Entity Enums

#### Job.JobStatus
- `PENDING` - Waiting to be scheduled
- `SCHEDULED` - Scheduled for future execution
- `RUNNING` - Currently executing
- `COMPLETED` - Execution completed successfully
- `FAILED` - Execution failed
- `CANCELLED` - Job was cancelled
- `PAUSED` - Job is temporarily paused

#### Job.JobFrequency
- `ONE_TIME` - Execute once at scheduled time
- `HOURLY` - Execute every hour
- `DAILY` - Execute every day
- `WEEKLY` - Execute every week
- `MONTHLY` - Execute every month
- `CUSTOM` - Execute based on cron expression

#### JobExecution.ExecutionStatus
- `PENDING` - Waiting to execute
- `RUNNING` - Currently executing
- `SUCCESS` - Executed successfully
- `FAILED` - Execution failed
- `SKIPPED` - Execution was skipped
- `TIMEOUT` - Execution timed out

---

## Job Execution Flow

### Detailed Execution Sequence

```
1. JOB SCHEDULING
   └─ User creates job via API
      └─ JobService.createJob()
         ├─ Create Job entity
         ├─ Save to database
         ├─ SchedulerService.scheduleJob()
         │  ├─ Create JobDetail
         │  ├─ Create Trigger based on frequency
         │  └─ Register with Quartz Scheduler
         └─ Return JobDto

2. JOB EXECUTION (Triggered by Quartz)
   └─ Quartz checks next_execution_time
      └─ JobExecutionQuartzJob.executeInternal()
         ├─ Retrieve Job from database
         ├─ Check if job is in runnable state
         ├─ JobExecutionService.createExecution()
         │  └─ Create JobExecution record (PENDING)
         ├─ Mark as RUNNING
         ├─ JobExecutor.execute(jobType, payload)
         │  ├─ Parse payload JSON
         │  ├─ Route to appropriate handler
         │  └─ Execute job logic
         │     ├─ EMAIL: Send email
         │     ├─ DATA_PROCESSING: Process data
         │     ├─ DATABASE_MAINTENANCE: Run maintenance
         │     ├─ API_CALL: Call external API
         │     ├─ LOG_CLEANUP: Clean logs
         │     └─ CUSTOM: Execute custom logic
         ├─ Execution successful?
         │  ├─ YES:
         │  │  ├─ JobExecutionService.markAsSuccess()
         │  │  ├─ Update execution: output, executionTimeMs
         │  │  ├─ Update job: totalExecutions, successfulExecutions
         │  │  └─ Update job status: COMPLETED
         │  │
         │  └─ NO:
         │     ├─ JobExecutionService.markAsFailed()
         │     ├─ Update execution: errorMessage, executionTimeMs
         │     ├─ Update job: totalExecutions, failedExecutions
         │     ├─ Increment retry count
         │     └─ shouldRetry()?
         │        ├─ YES:
         │        │  ├─ retryJob(job)
         │        │  ├─ Calculate retry delay
         │        │  ├─ Set nextExecutionTime
         │        │  └─ Mark SCHEDULED
         │        │
         │        └─ NO:
         │           └─ Mark FAILED
         │
         ├─ Handle recurring jobs
         │  └─ If frequency != ONE_TIME:
         │     ├─ Calculate next execution time
         │     ├─ Update nextExecutionTime
         │     └─ Mark SCHEDULED
         │
         └─ Log execution result

3. MONITORING & HISTORY
   └─ User retrieves execution history
      └─ JobExecutionController.getExecutionHistory()
         ├─ JobExecutionService.getExecutionHistory()
         ├─ Query JobExecution records for job
         └─ Return paginated results with details
```

---

## Scalability Architecture

### Horizontal Scaling

```
┌──────────────────────────────────────────────┐
│         Load Balancer (Nginx/HAProxy)        │
│              (Round Robin)                   │
└─────────────────┬──────────────────────────┘
                  │
        ┌─────────┼─────────┬──────────┐
        │         │         │          │
   ┌────▼──┐ ┌───▼──┐ ┌───▼──┐ ┌───▼──┐
   │App 1  │ │App 2 │ │App 3 │ │App N │
   │:8080  │ │:8080 │ │:8080 │ │:8080 │
   └────┬──┘ └───┬──┘ └───┬──┘ └───┬──┘
        │        │        │        │
        └────────┼────────┼────────┘
                 │
         ┌───────▼────────┐
         │  PostgreSQL    │
         │  (Primary DB)  │
         └────────────────┘
```

### Quartz Clustering

```
┌──────────────────────────────────────────────┐
│  Quartz Cluster Configuration                │
├──────────────────────────────────────────────┤
│                                              │
│  Instance 1        Instance 2      Instance N│
│  ┌──────────┐      ┌──────────┐   ┌────────┐│
│  │Scheduler │      │Scheduler │   │Scheduler││
│  │Thread:5  │      │Thread:5  │   │Thread:5 ││
│  └────┬─────┘      └────┬─────┘   └────┬───┘│
│       │                 │              │    │
│       └─────────────────┼──────────────┘    │
│                         │                   │
│       ┌─────────────────▼────────────────┐  │
│       │ Shared Database Coordination     │  │
│       │ ├─ qrtz_locks (Row-level lock)   │  │
│       │ ├─ qrtz_triggers (Sync triggers) │  │
│       │ └─ qrtz_job_details (Job store)  │  │
│       └─────────────────────────────────┘  │
│                                              │
│  Benefits:                                   │
│  ✓ No single point of failure                │
│  ✓ Automatic failover                        │
│  ✓ Load distribution                         │
│  ✓ Only one node executes each job           │
│                                              │
└──────────────────────────────────────────────┘
```

### Caching Strategy

```
┌─────────────────────────────────────────┐
│  Caching Layers                         │
├─────────────────────────────────────────┤
│                                         │
│  L1: Application Cache (In-Memory)     │
│  ├─ User credentials (TTL: 1 hour)     │
│  ├─ Job configurations (TTL: 30 mins)  │
│  └─ Invalidated on update              │
│                                         │
│  L2: Redis Cache (Optional)            │
│  ├─ Session data                       │
│  ├─ Frequently accessed jobs           │
│  └─ Job execution summaries            │
│                                         │
│  L3: Database Indexes                  │
│  ├─ user_id on jobs table              │
│  ├─ status on jobs table               │
│  └─ next_execution_time on jobs        │
│                                         │
└─────────────────────────────────────────┘
```

---

## Security Architecture

### Authentication & Authorization Flow

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │ 1. Send credentials
       │    (username, password)
       │
   ┌───▼──────────────────────┐
   │ AuthController           │
   │ POST /auth/login         │
   └───┬──────────────────────┘
       │ 2. Validate credentials
       │
   ┌───▼──────────────────────┐
   │ AuthService              │
   └───┬──────────────────────┘
       │ 3. Load user details
       │
   ┌───▼──────────────────────┐
   │ CustomUserDetailsService │
   │ (UserRepository)         │
   └───┬──────────────────────┘
       │ 4. Authenticate
       │
   ┌───▼──────────────────────┐
   │ AuthenticationManager    │
   │ (Spring Security)        │
   └───┬──────────────────────┘
       │ 5. Generate JWT
       │
   ┌───▼──────────────────────┐
   │ JwtTokenProvider         │
   │ .generateToken()         │
   └───┬──────────────────────┘
       │ 6. Return token
       │
   ┌───▼──────────────────────┐
   │ AuthResponseDto          │
   └───┬──────────────────────┘
       │
       ▼
   ┌─────────────┐
   │   Client    │
   │ (token)     │
   └─────────────┘

SUBSEQUENT REQUESTS:
┌─────────────┐
│   Client    │
│ + JWT token │
└──────┬──────┘
       │ Authorization: Bearer <token>
       │
   ┌───▼──────────────────────┐
   │ JwtAuthenticationFilter  │
   └───┬──────────────────────┘
       │ 1. Extract token
       │ 2. Validate signature
       │ 3. Check expiration
       │ 4. Extract username
       │ 5. Set SecurityContext
       │
   ┌───▼──────────────────────┐
   │ Allowed?                 │
   └──┬──────────┬────────────┘
      │ YES      │ NO
      │          └─────────► 401 Unauthorized
      │
  ┌───▼──────────┐
  │ Process      │
  │ Request      │
  └──────────────┘
```

### Role-Based Access Control (RBAC)

```
┌─────────────────────────────────────────────┐
│  User Authorization Matrix                  │
├─────────────────────────────────────────────┤
│                                             │
│  RESOURCE        │ GET | POST | PUT | DELETE│
│  ─────────────────────────────────────────  │
│  Own Jobs        │  ✓  │  ✓  │  ✓ │  ✓    │
│  Other's Jobs    │  ✗  │  ✗  │  ✗ │  ✗    │
│  Job Executions  │  ✓  │  ✗  │  ✗ │  ✗    │
│  Statistics      │  ✓  │  ✗  │  ✗ │  ✗    │
│  Auth Endpoints  │  ✗  │  ✓  │  ✗ │  ✗    │
│                                             │
│  Implementation: Filtered by user_id       │
│  All queries include: WHERE user_id = :id  │
│                                             │
└─────────────────────────────────────────────┘
```

### Data Security

```
┌────────────────────────────────────┐
│  Data Protection Measures          │
├────────────────────────────────────┤
│                                    │
│  1. Password Hashing               │
│     └─ BCrypt with salt (10 rounds)│
│                                    │
│  2. JWT Token Security             │
│     ├─ HMAC-SHA512 signature       │
│     ├─ 24-hour expiration          │
│     └─ Secure secret key           │
│                                    │
│  3. Database Encryption (Optional) │
│     └─ PostgreSQL pgcrypto        │
│                                    │
│  4. HTTPS/TLS                      │
│     ├─ For production deployment   │
│     └─ Prevents man-in-the-middle  │
│                                    │
│  5. SQL Injection Prevention        │
│     └─ Parameterized queries (JPA) │
│                                    │
│  6. CSRF Protection                │
│     └─ Disabled (stateless API)    │
│                                    │
│  7. Input Validation               │
│     └─ @Valid annotations on DTOs  │
│                                    │
└────────────────────────────────────┘
```

---

## Performance Optimization

### Database Query Optimization

```
1. INDEX STRATEGY
   ├─ users
   │  ├─ username (UNIQUE, B-tree)
   │  └─ email (UNIQUE, B-tree)
   │
   ├─ jobs
   │  ├─ (user_id) - Foreign key
   │  ├─ (status) - Frequently filtered
   │  ├─ (next_execution_time) - Scheduler lookup
   │  └─ (user_id, status) - Composite index
   │
   └─ job_executions
      ├─ (job_id) - Foreign key
      ├─ (status) - Frequently filtered
      └─ (started_at) - Range queries

2. QUERY OPTIMIZATION
   ├─ Use SELECT * sparingly
   ├─ Pagination for large result sets
   ├─ Batch operations for inserts
   └─ Query result caching

3. CONNECTION POOLING
   └─ HikariCP Configuration
      ├─ max_size: 20
      ├─ min_idle: 5
      └─ connection_timeout: 30s
```

### Memory Management

```
JVM Settings:
├─ Initial Heap: 512MB (-Xms512M)
├─ Maximum Heap: 1GB (-Xmx1G)
├─ Young Generation GC: G1GC
└─ Monitoring: JMX metrics

Application Optimization:
├─ Lazy loading of entities
├─ Batch fetch strategies
├─ Stateless HTTP (no sessions)
└─ Connection pooling
```

---

## Monitoring & Observability

### Key Metrics to Track

```
1. APPLICATION METRICS
   ├─ Request count
   ├─ Response time (p50, p95, p99)
   ├─ Error rate
   └─ Active connections

2. JOB METRICS
   ├─ Total jobs created
   ├─ Job success rate
   ├─ Job failure rate
   ├─ Average execution time
   └─ Retry rate

3. DATABASE METRICS
   ├─ Connection pool usage
   ├─ Query execution time
   ├─ Slow queries
   └─ Database size

4. SYSTEM METRICS
   ├─ CPU usage
   ├─ Memory usage
   ├─ Disk I/O
   └─ Network I/O
```

### Logging Strategy

```
LOG LEVELS:
├─ DEBUG: Job scheduling, method entry/exit
├─ INFO: Job creation, execution, status changes
├─ WARN: Retry attempts, high failure rates
└─ ERROR: Job failures, exceptions, system errors

LOG FORMAT:
timestamp [thread] level logger - message

RETENTION:
├─ File: 30 days
├─ Size: 10MB per file
├─ Total: 1GB max
└─ Rotation: Daily + Size-based
```


