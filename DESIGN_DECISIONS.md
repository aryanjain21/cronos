# Design & Architecture Decisions Document

## Overview

This document outlines the key architectural decisions, design patterns, and implementation choices made in the Chronos Job Scheduling System.

---

## Table of Contents

1. [Architectural Patterns](#architectural-patterns)
2. [Technology Choices](#technology-choices)
3. [Design Decisions](#design-decisions)
4. [Data Model Design](#data-model-design)
5. [Security Architecture](#security-architecture)
6. [Scalability & Performance](#scalability--performance)
7. [Error Handling & Resilience](#error-handling--resilience)
8. [API Design](#api-design)

---

## Architectural Patterns

### 1. Layered Architecture

**Pattern**: Traditional 3-tier layered architecture

```
┌─────────────────────────┐
│   Presentation Layer    │ (REST API Controllers)
├─────────────────────────┤
│   Business Logic Layer  │ (Service Classes)
├─────────────────────────┤
│   Data Access Layer     │ (Repositories, JPA)
├─────────────────────────┤
│   Database Layer        │ (PostgreSQL)
└─────────────────────────┘
```

**Benefits**:

- Clear separation of concerns
- Easy to test each layer independently
- Simple to understand and maintain
- Good for team development

**Implementation**:

```
com.chronos
├── api          (Controllers, DTOs)
├── service      (Business logic)
├── domain       (Entities, Repositories)
└── config       (Configuration, Security)
```

---

### 2. Service-Oriented Architecture (SOA)

**Pattern**: Services handle distinct business concerns

```
┌──────────────────┐
│  AuthService     │  User authentication & authorization
├──────────────────┤
│  JobService      │  Job CRUD operations
├──────────────────┤
│  SchedulerService│  Job scheduling & trigger management
├──────────────────┤
│  JobExecution    │  Execution tracking & history
│  Service         │
└──────────────────┘
```

**Benefits**:

- Single Responsibility Principle
- Easy to extend with new services
- Testable and mockable
- Reusable business logic

---

### 3. Repository Pattern

**Pattern**: Abstract data access logic behind repositories

```
interface JobRepository extends JpaRepository<Job, Long> {
    List<Job> findByUser(User user);
    List<Job> findByUserAndStatus(User user, JobStatus status);
    Optional<Job> findByIdAndUser(Long id, User user);
}
```

**Benefits**:

- Decouples business logic from persistence
- Easy to swap implementations (in-memory, cache, etc.)
- Centralized query logic
- Testable with mocks

---

### 4. Data Transfer Object (DTO) Pattern

**Pattern**: Separate internal models from API representations

```
// Entity (Database)
@Entity
public class Job {
    private String jobPayload;
    // Complex internal state
}

// DTO (API Response)
@Getter
public class JobDto {
    private String jobPayload;
    // Only public-facing fields
}
```

**Benefits**:

- API versioning without DB changes
- Hides internal implementation
- Flexible response formats
- Version compatibility

---

### 5. Dependency Injection

**Pattern**: Spring's constructor-based dependency injection

```java
@Service
public class JobService {
    private final JobRepository jobRepository;
    private final SchedulerService schedulerService;

    public JobService(JobRepository jobRepository,
                      SchedulerService schedulerService) {
        this.jobRepository = jobRepository;
        this.schedulerService = schedulerService;
    }
}
```

**Benefits**:

- Loose coupling
- Easy testing with mock objects
- Clear dependencies
- Lifecycle management

---

### 6. Facade Pattern for Job Execution

**Pattern**: JobExecutor acts as facade for different job type handlers

```java
public String execute(String jobType, Map<String, Object> payload) {
    return switch (jobType.toUpperCase()) {
        case "EMAIL" -> executeEmailJob(payload);
        case "API_CALL" -> executeApiCallJob(payload);
        case "SHELL_COMMAND" -> executeShellCommandJob(payload);
        // ... more cases
        default -> throw new IllegalArgumentException();
    };
}
```

**Benefits**:

- Unified interface for different job types
- Easy to add new job types
- Centralized error handling
- Encapsulated complexity

---

## Technology Choices

### Backend

#### Java Spring Boot 3.x

**Decision**: Use Spring Boot for backend framework

**Rationale**:

- **Maturity**: Proven in enterprise environments
- **Ecosystem**: Rich ecosystem of libraries and tools
- **Productivity**: Rapid development with conventions
- **Community**: Large community, abundant resources
- **Cloud-Ready**: Excellent cloud deployment support

**Alternatives Considered**:

- Node.js/Express - Not chosen due to lack of strong typing and mature job scheduling
- Python/Django - Not chosen due to performance requirements for large job volumes
- Go - Not chosen to maintain team expertise in Java

---

#### PostgreSQL

**Decision**: Use PostgreSQL as primary database

**Rationale**:

- **ACID Compliance**: Ensures data consistency
- **Advanced Features**: JSON support, arrays, full-text search
- **Performance**: Optimized for complex queries
- **Scalability**: Proven at enterprise scale
- **Open Source**: No licensing costs
- **Quartz Support**: Native JDBC JobStore support

**Alternatives Considered**:

- MySQL - Not chosen due to weaker JSON support
- MongoDB - Not chosen due to need for ACID compliance
- SQLite - Not chosen due to scalability limitations

---

#### Quartz Scheduler

**Decision**: Use Quartz Scheduler for job scheduling

**Rationale**:

- **Clustering**: Supports distributed scheduling
- **Persistence**: Jobs survive application restarts
- **Flexibility**: Complex scheduling with CRON support
- **Reliability**: Transaction-aware, fail-safe
- **Maturity**: Industry standard for job scheduling
- **Integration**: Native Spring Boot integration

**Alternatives Considered**:

- Spring's @Scheduled - Not chosen, lacks persistence and clustering
- APScheduler (Python) - Not chosen due to language mismatch
- AWS Lambda + CloudWatch - Not chosen due to vendor lock-in

---

### Frontend

#### React with TypeScript

**Decision**: Use React and TypeScript for frontend

**Rationale**:

- **Type Safety**: TypeScript prevents runtime errors
- **Component Reusability**: React's component model
- **Developer Experience**: Rich tooling and hot reload
- **Performance**: Virtual DOM for efficient updates
- **Ecosystem**: Largest React ecosystem
- **Team Fit**: Popular and widely known

**Alternatives Considered**:

- Vue.js - Good choice, but less widely adopted
- Angular - Overkill for this project's complexity
- Vanilla JS - Not scalable for feature-rich dashboard

---

#### Vite

**Decision**: Use Vite for frontend build tool

**Rationale**:

- **Performance**: Extremely fast builds and HMR
- **Modern**: Built on native ES modules
- **Zero Config**: Works out of the box
- **Smaller Bundle**: Efficient tree-shaking

**Alternatives Considered**:

- Webpack - Slower builds, more configuration
- Create React App - Less control, slower
- Parcel - Good but less optimized for React

---

## Design Decisions

### 1. Job Payload as JSON String

**Decision**: Store job-specific parameters as JSON strings

```sql
CREATE TABLE jobs (
    id BIGINT PRIMARY KEY,
    job_type VARCHAR(50),
    job_payload TEXT,  -- JSON string
    -- ...
);
```

**Rationale**:

- **Flexibility**: Easy to add new job types and parameters
- **Extensibility**: No schema changes for new parameters
- **Schema Evolution**: Supports new fields without migrations
- **Simplicity**: Single table instead of complex inheritance

**Implementation**:

```java
// Store as JSON string
String payloadJson = objectMapper.writeValueAsString(payload);
job.setJobPayload(payloadJson);

// Parse when needed
Map<String, Object> payload = objectMapper.readValue(
    job.getJobPayload(),
    new TypeReference<Map<String, Object>>() {}
);
```

**Tradeoff**:

- Cannot query by payload fields (acceptable for this use case)
- Requires explicit validation (mitigated by PayloadValidator)

---

### 2. User Isolation at Repository Level

**Decision**: Filter all queries by user ID at repository level

```java
@Repository
public interface JobRepository extends JpaRepository<Job, Long> {
    List<Job> findByUser(User user);

    Optional<Job> findByIdAndUser(Long id, User user);
}
```

**Rationale**:

- **Security**: Prevents unauthorized data access
- **Multi-Tenancy**: Safe for multiple users
- **Compliance**: Meets data isolation requirements
- **Simplicity**: Enforced at data layer

**Implementation Pattern**:

```java
public JobDto getJobById(Long jobId, Long userId) {
    User user = userRepository.findById(userId).orElseThrow();
    Job job = jobRepository.findByIdAndUser(jobId, user)
        .orElseThrow(() -> new JobNotFoundException());
    return mapper.map(job, JobDto.class);
}
```

**Security Benefit**: Even if JWT is compromised, user can only access their own data.

---

### 3. JWT for Stateless Authentication

**Decision**: Use JWT tokens for authentication

```java
public String generateToken(String username, Long userId) {
    return Jwts.builder()
        .subject(username)
        .claim("userId", userId)
        .issuedAt(new Date())
        .expiration(new Date(System.currentTimeMillis() + EXPIRATION))
        .signWith(key, SignatureAlgorithm.HS512)
        .compact();
}
```

**Rationale**:

- **Stateless**: No server-side session storage
- **Scalability**: Works across multiple instances
- **Mobile-Friendly**: Natural for mobile apps
- **Standard**: OAuth 2.0 compatible

**Token Structure**:

```
Header.Payload.Signature

Payload contains:
{
    "sub": "username",
    "userId": 123,
    "iat": 1703078400,
    "exp": 1703164800
}
```

**Security Measures**:

- Tokens expire after 24 hours
- Signed with strong secret key
- Validated on every request
- HTTPS enforced in production

---

### 4. Automatic Retry with Exponential Backoff

**Decision**: Implement retry logic with exponential backoff

```java
public void retryFailedJob(Job job) {
    if (job.getRetryCount() < job.getMaxRetries()) {
        long delaySeconds = job.getRetryDelaySeconds() *
                           (long) Math.pow(2, job.getRetryCount());

        LocalDateTime nextRetry = LocalDateTime.now()
            .plusSeconds(delaySeconds);

        job.setNextExecutionTime(nextRetry);
        job.setRetryCount(job.getRetryCount() + 1);
    }
}
```

**Rationale**:

- **Reliability**: Transient failures are automatically retried
- **Resource Management**: Exponential backoff prevents overwhelming services
- **Configurability**: Each job can have custom retry settings
- **Observability**: Failed attempts are logged

**Backoff Strategy**:

- Attempt 1: Immediate retry
- Attempt 2: 2× delay
- Attempt 3: 4× delay
- Attempt 4: 8× delay

---

### 5. Execution History in Separate Table

**Decision**: Create separate `job_executions` table for history

```sql
CREATE TABLE job_executions (
    id BIGINT PRIMARY KEY,
    job_id BIGINT,
    status VARCHAR(50),
    start_time TIMESTAMP,
    end_time TIMESTAMP,
    output TEXT,
    error_message TEXT,
    FOREIGN KEY (job_id) REFERENCES jobs(id)
);
```

**Rationale**:

- **Audit Trail**: Complete history of all executions
- **Analytics**: Enable statistics and trend analysis
- **Performance**: Separate from job configuration
- **Retention**: Can archive old executions
- **Debugging**: Detailed logs for troubleshooting

**Usage Examples**:

```sql
-- Get recent failures
SELECT * FROM job_executions
WHERE job_id = 1 AND status = 'FAILED'
ORDER BY end_time DESC LIMIT 10;

-- Calculate success rate
SELECT
    COUNT(*) FILTER (WHERE status = 'COMPLETED') as successes,
    COUNT(*) FILTER (WHERE status = 'FAILED') as failures,
    COUNT(*) as total
FROM job_executions
WHERE job_id = 1;

-- Average execution time
SELECT AVG(EXTRACT(EPOCH FROM (end_time - start_time)))
FROM job_executions
WHERE job_id = 1;
```

---

### 6. RESTful API Design

**Decision**: Follow REST principles for API design

**Resource URLs**:

```
GET    /jobs              - List all jobs
POST   /jobs              - Create job
GET    /jobs/{id}         - Get specific job
PUT    /jobs/{id}         - Update job
DELETE /jobs/{id}         - Delete job
POST   /jobs/{id}/cancel  - Action endpoint
```

**Response Format**:

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

**HTTP Status Codes**:

- 200 OK: Successful GET/PUT
- 201 Created: Successful POST
- 400 Bad Request: Validation error
- 401 Unauthorized: Missing/invalid token
- 403 Forbidden: Insufficient permissions
- 404 Not Found: Resource doesn't exist
- 500 Server Error: Unexpected error

**Rationale**:

- **Standard**: Widely understood API design
- **Cacheable**: GET requests can be cached
- **Stateless**: Follows REST principles
- **Client-Friendly**: Easy to consume

---

### 7. OpenAPI/Swagger Documentation

**Decision**: Generate API documentation from code

```java
@PostMapping("/jobs")
@Operation(summary = "Create a new scheduled job")
@SecurityRequirement(name = "Bearer Authentication")
public ResponseEntity<ApiResponse<JobDto>> createJob(@RequestBody CreateJobDto dto) {
    // Implementation
}
```

**Benefits**:

- **Always Current**: Docs generated from code
- **Interactive**: Swagger UI for testing
- **Client Generation**: SDKs can be auto-generated
- **Discovery**: Self-documenting API

**Access Point**: http://localhost:8081/swagger-ui.html

---

## Data Model Design

### Entity Relationships

```
┌────────────┐         ┌──────────┐         ┌─────────────────┐
│   users    │────────►│   jobs   │────────►│ job_executions  │
├────────────┤  1:N    ├──────────┤  1:N    ├─────────────────┤
│ id (PK)    │         │ id (PK)  │         │ id (PK)         │
│ username   │         │ user_id  │         │ job_id (FK)     │
│ email      │         │ job_type │         │ status          │
│ password   │         │ status   │         │ start_time      │
└────────────┘         │ frequency│         │ end_time        │
                       │ payload  │         │ output          │
                       │ ...      │         │ error_message   │
                       └──────────┘         └─────────────────┘
```

### Database Indexes for Performance

```sql
-- User queries
CREATE INDEX idx_users_username ON users(username) UNIQUE;
CREATE INDEX idx_users_email ON users(email) UNIQUE;

-- Job queries
CREATE INDEX idx_jobs_user_id ON jobs(user_id);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_next_execution ON jobs(next_execution_time);

-- Execution queries
CREATE INDEX idx_executions_job_id ON job_executions(job_id);
CREATE INDEX idx_executions_status ON job_executions(status);
CREATE INDEX idx_executions_time ON job_executions(start_time, end_time);
```

### Query Optimization

**Problem**: Large tables with many rows
**Solution**: Strategic indexes and pagination

```java
// Paginated queries
Page<Job> jobs = jobRepository.findByUser(
    user,
    PageRequest.of(0, 10, Sort.by("createdAt").descending())
);

// Lazy loading for relationships
@ManyToOne(fetch = FetchType.LAZY)
private User user;
```

---

## Security Architecture

### Authentication Flow

```
1. User submits credentials
            ↓
2. Credentials validated (BCrypt)
            ↓
3. JWT token generated with claims
            ↓
4. Token returned to client
            ↓
5. Client includes token in Authorization header
            ↓
6. JwtAuthenticationFilter validates token
            ↓
7. Request processed with user context
```

### Authorization Strategy

**User Isolation** - All queries filtered by user ID:

```java
// Bad - could expose data
Job job = jobRepository.findById(jobId).orElseThrow();

// Good - user-isolated query
Job job = jobRepository.findByIdAndUser(jobId, currentUser).orElseThrow();
```

### Password Security

```java
// BCrypt with 10 salt rounds
passwordEncoder.encode("password123")
// Stored as: $2a$10$...encrypted_hash...
```

### CORS Configuration

```java
@Configuration
public class CorsConfiguration implements WebMvcConfigurer {
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
            .allowedOrigins("http://localhost:3000")
            .allowedMethods("GET", "POST", "PUT", "DELETE")
            .allowCredentials(true)
            .maxAge(3600);
    }
}
```

---

## Scalability & Performance

### Horizontal Scaling with Quartz Clustering

```yaml
spring:
  quartz:
    properties:
      org:
        quartz:
          scheduler:
            instanceId: AUTO # Automatic node ID
            isClustered: true
          jobStore:
            class: org.quartz.impl.jdbcjobstore.JobStoreTX
            driverDelegateClass: org.quartz.impl.jdbcjobstore.PostgreSQLDelegate
            tablePrefix: qrtz_
```

**Benefits**:

- Multiple nodes share single database
- Automatic failover
- Distributed job execution
- No single point of failure

### Load Balancing

```
                    ┌─────────────┐
                    │   Nginx     │
                    │ Load        │
                    │ Balancer    │
                    └──────┬──────┘
                           │
                ┌──────────┼──────────┐
                │          │          │
        ┌───────▼───┐  ┌──▼────┐  ┌──▼────┐
        │ Backend 1 │  │Backend│  │Backend│
        │ (Port     │  │ 2     │  │ 3     │
        │  8081)    │  │       │  │       │
        └────┬──────┘  └───┬───┘  └───┬───┘
             │             │           │
             └─────────────┼───────────┘
                           │
                    ┌──────▼──────┐
                    │  PostgreSQL │
                    │  (Database) │
                    │  + Quartz   │
                    │  JobStore   │
                    └─────────────┘
```

### Connection Pooling

**HikariCP Configuration**:

```yaml
spring:
  datasource:
    hikari:
      maximumPoolSize: 20
      minimumIdle: 5
      connectionTimeout: 30000
      idleTimeout: 600000
```

### Caching Strategy

```java
@Cacheable(value = "jobs", key = "#jobId")
public JobDto getJobById(Long jobId, Long userId) {
    // Database query only on cache miss
}

@CacheEvict(value = "jobs", key = "#job.id")
public void updateJob(Job job) {
    // Invalidate cache on update
}
```

---

## Error Handling & Resilience

### Global Exception Handler

```java
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(JobNotFoundException.class)
    public ResponseEntity<ApiResponse<?>> handleJobNotFound(
            JobNotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(ApiResponse.error("JOB_NOT_FOUND", e.getMessage()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<?>> handleGeneric(
            Exception e) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(ApiResponse.error("INTERNAL_ERROR",
                  "An unexpected error occurred"));
    }
}
```

### Retry Logic for Failed Jobs

```java
public void handleJobFailure(Job job, String errorMessage) {
    job.setLastFailureTime(LocalDateTime.now());
    job.setLastFailureReason(errorMessage);
    job.setFailedExecutions(job.getFailedExecutions() + 1);

    if (job.getRetryCount() < job.getMaxRetries()) {
        // Schedule retry with backoff
        scheduleRetry(job);
    } else {
        // Mark as failed
        job.setStatus(JobStatus.FAILED);
    }
}
```

### Circuit Breaker Pattern (Optional)

```java
@CircuitBreaker(
    delay = 5000,
    successThreshold = 5,
    failureThreshold = 3,
    timeoutDuration = 60000
)
public ResponseEntity<ApiResponse<?>> executeApiCall(String url) {
    // Makes 3 failed calls trigger circuit open
    // Waits 5 seconds before attempting recovery
}
```

---

## API Design

### Versioning Strategy

**URL-based versioning**:

```
GET /api/v1/jobs
GET /api/v2/jobs
```

**Header-based versioning**:

```
GET /api/jobs
Accept-Version: 2.0
```

### Pagination Design

```java
// Request
GET /jobs?page=0&size=10&sort=createdAt,desc

// Response
{
    "content": [],
    "totalElements": 100,
    "totalPages": 10,
    "currentPage": 0,
    "pageSize": 10
}
```

### Filtering Strategy

```java
// Multiple filters
GET /jobs?status=COMPLETED&frequency=DAILY&page=0&size=20

// Time range
GET /jobs/executions?from=2024-01-01&to=2024-12-31
```

### Response Format Consistency

**Success Response**:

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

**Error Response**:

```json
{
  "success": false,
  "message": "Error description",
  "data": null
}
```

---

## Summary of Key Decisions

| Decision       | Choice      | Rationale                               |
| -------------- | ----------- | --------------------------------------- |
| Scheduler      | Quartz      | Clustering, persistence, reliability    |
| Database       | PostgreSQL  | ACID, scalability, advanced features    |
| Auth           | JWT         | Stateless, scalable, mobile-friendly    |
| API Style      | REST        | Standard, cacheable, client-friendly    |
| Frontend       | React+TS    | Type safety, component reusability      |
| Build Tool     | Vite        | Fast builds, modern, efficient          |
| Job Params     | JSON String | Flexible, extensible, no schema changes |
| Data Isolation | User Level  | Security, multi-tenancy, compliance     |

---

**For implementation details, see the main [README.md](README.md) and [API_PAYLOAD_REFERENCE.md](API_PAYLOAD_REFERENCE.md)**
