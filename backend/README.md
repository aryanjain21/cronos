# Chronos - Distributed Job Scheduling System

## 📋 Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [System Architecture](#system-architecture)
4. [High-Level Design (HLD)](#high-level-design)
5. [Data Flow Diagrams](#data-flow-diagrams)
6. [Technical Stack](#technical-stack)
7. [Installation & Setup / Running Locally](#installation--setup)
8. [API Documentation](#api-documentation)
9. [Usage Examples](#usage-examples)
10. [Database Schema](#database-schema)
11. [Design Decisions](#design-decisions)
12. [Scalability Considerations](#scalability-considerations)

---

## Overview

**Chronos** is a robust, scalable, distributed job scheduling system built with Java Spring Boot and PostgreSQL. It enables users to submit, manage, monitor, and execute both one-time and recurring jobs with comprehensive failure handling, retry mechanisms, and detailed execution logging.

The system is designed with enterprise-grade reliability in mind, supporting:

- Multiple concurrent job executions
- Automatic retry with exponential backoff
- Detailed job execution history
- Real-time job status monitoring
- RESTful API for frontend integration
- JWT-based authentication and authorization

---

## Features

### 1. **Job Submission**

- Submit jobs for immediate or scheduled execution
- Support for one-time and recurring jobs
- Multiple job types (Email, Data Processing, Database Maintenance, Custom, API Calls, Log Cleanup)
- Flexible scheduling with cron expressions

### 2. **Recurring Jobs**

- Hourly, Daily, Weekly, and Monthly scheduling
- Custom cron expression support
- Automatic rescheduling after execution

### 3. **Job Management**

- View job status and execution history
- Cancel, pause, and resume jobs
- Update job configurations
- Delete completed or failed jobs
- Filter jobs by status

### 4. **Failure Handling**

- Automatic retry mechanism with configurable attempts
- Exponential backoff retry delays
- Detailed failure reason logging
- Failure notifications and tracking

### 5. **Logging and Monitoring**

- Comprehensive execution logs
- Job execution metrics and statistics
- Real-time status updates
- Performance monitoring (execution time tracking)
- User dashboard with job analytics

### 6. **Security**

- JWT-based authentication
- User isolation (users can only access their own jobs)
- Role-based access control
- Secure password storage with BCrypt hashing

---

## System Architecture

### High-Level Design (HLD)

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                                  │
├─────────────────────────────────────────────────────────────────────┤
│  Frontend Application (React/Vue/Angular)                            │
│  - Job Dashboard                                                     │
│  - Job Creation Form                                                │
│  - Execution History                                                │
└─────────────────────────────────────────────────────────────────────┘
                              │
                         HTTP/REST
                              │
┌─────────────────────────────────────────────────────────────────────┐
│                      API GATEWAY LAYER                               │
├─────────────────────────────────────────────────────────────────────┤
│  Spring Boot Application (Port 8080)                                │
│  - Authentication Endpoints                                         │
│  - Job Management Endpoints                                         │
│  - Execution Monitoring Endpoints                                   │
│  - Swagger/OpenAPI Documentation                                    │
└─────────────────────────────────────────────────────────────────────┘
                              │
                  ┌───────────┴───────────┐
                  │                       │
┌─────────────────┴──────────┐  ┌────────┴──────────────────┐
│   SERVICE LAYER            │  │  SCHEDULING LAYER        │
├────────────────────────────┤  ├──────────────────────────┤
│ - AuthService              │  │ - Quartz Scheduler       │
│ - JobService               │  │ - JobExecutor            │
│ - JobExecutionService      │  │ - Job Triggers           │
│ - SchedulerService         │  │ - Automatic Retries      │
└────────────────────────────┘  └──────────────────────────┘
                  │                       │
                  └───────────┬───────────┘
                              │
┌─────────────────────────────────────────────────────────────────────┐
│                   DATA ACCESS LAYER (JPA)                           │
├─────────────────────────────────────────────────────────────────────┤
│ - UserRepository                                                    │
│ - JobRepository                                                     │
│ - JobExecutionRepository                                            │
│ - Custom Query Implementations                                      │
└─────────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────────┐
│                    DATABASE LAYER                                    │
├─────────────────────────────────────────────────────────────────────┤
│  PostgreSQL (Version 12+)                                           │
│  ├── users table (User credentials & metadata)                     │
│  ├── jobs table (Job configurations & schedules)                   │
│  ├── job_executions table (Execution history & logs)               │
│  └── Quartz tables (Scheduler state & triggers)                    │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                    Spring Boot Application                        │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              REST API Controllers                        │  │
│  │  ┌─────────────────┐  ┌─────────────────┐             │  │
│  │  │ AuthController  │  │ JobController   │             │  │
│  │  └─────────────────┘  └─────────────────┘             │  │
│  │  ┌──────────────────────────────────────┐             │  │
│  │  │  JobExecutionController              │             │  │
│  │  └──────────────────────────────────────┘             │  │
│  └──────────────────────────────────────────────────────────┘  │
│                           │                                    │
│  ┌────────────────────────┴────────────────────────────────┐  │
│  │              Service Layer                             │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────────────────┐   │  │
│  │  │AuthService│ │JobService│ │JobExecutionService  │   │  │
│  │  └──────────┘ └──────────┘ └──────────────────────┘   │  │
│  │  ┌──────────────┐                                     │  │
│  │  │SchedulerService                                   │  │
│  │  └──────────────┘                                     │  │
│  └────────────────────────────────────────────────────────┘  │
│                           │                                    │
│  ┌────────────────────────┴────────────────────────────────┐  │
│  │              Quartz Scheduling Engine                  │  │
│  │  ┌───────────────────────────────────────────────────┐ │  │
│  │  │ JobExecutionQuartzJob │ JobExecutor              │ │  │
│  │  │ Trigger Management    │ Job Type Handlers        │ │  │
│  │  └───────────────────────────────────────────────────┘ │  │
│  └────────────────────────────────────────────────────────┘  │
│                           │                                    │
│  ┌────────────────────────┴────────────────────────────────┐  │
│  │              Data Access Layer (JPA)                   │  │
│  │  ┌──────────────────────────────────────────────────┐  │  │
│  │  │ UserRepository │ JobRepository │ JobExecution   │  │  │
│  │  └──────────────────────────────────────────────────┘  │  │
│  └────────────────────────────────────────────────────────┘  │
│                           │                                    │
└───────────────────────────┼────────────────────────────────────┘
                            │
                   ┌────────┴────────┐
                   │                 │
            PostgreSQL DB       Quartz Tables
```

---

## Data Flow Diagrams

### 1. Job Creation Flow

```
┌─────────────┐
│   User      │
└──────┬──────┘
       │ POST /api/jobs
       ▼
┌──────────────────────────────────┐
│  AuthController.authenticate()   │
│  (JWT Validation)                │
└──────────────┬───────────────────┘
               │
       ┌───────▼────────┐
       │ Valid Token?   │
       └───┬────────┬───┘
           │ YES    │ NO
           │        └────────────▶ Return 401 Unauthorized
           │
       ┌───▼──────────────────────┐
       │ JobController.createJob()│
       └───┬──────────────────────┘
           │
       ┌───▼──────────────────────┐
       │ JobService.createJob()   │
       │ - Create Job entity      │
       │ - Save to DB             │
       └───┬──────────────────────┘
           │
       ┌───▼──────────────────────────┐
       │ SchedulerService.schedule()  │
       │ - Create Quartz trigger      │
       │ - Register in scheduler      │
       └───┬──────────────────────────┘
           │
       ┌───▼──────────────────────┐
       │ Return JobDto            │
       │ HTTP 201 Created         │
       └──────────────────────────┘
```

### 2. Job Execution Flow

```
┌──────────────────────────────────┐
│  Quartz Scheduler (Background)   │
│  Monitors: next_execution_time   │
└──────────────┬───────────────────┘
               │
        ┌──────▼──────────┐
        │ Time >= Next?   │
        └──┬──────────┬───┘
           │ YES      │ NO
           │          └──→ Continue monitoring
           │
       ┌───▼────────────────────────────────┐
       │ JobExecutionQuartzJob.execute()    │
       └───┬────────────────────────────────┘
           │
       ┌───▼──────────────────────────────┐
       │ JobExecutionService.create()     │
       │ Create execution record          │
       └───┬──────────────────────────────┘
           │
       ┌───▼─────────────────────────────┐
       │ Mark as RUNNING                 │
       │ Update job status = RUNNING     │
       └───┬─────────────────────────────┘
           │
       ┌───▼─────────────────────────────────────┐
       │ JobExecutor.execute(jobType, payload)  │
       │ - Route to job handler                 │
       │ - Execute job logic                    │
       └───┬─────────────────────────────────────┘
           │
       ┌───┴───────────────────────────┬─────────────────┐
       │ Execution Status              │                 │
       └───┬─────────────────┬──────────▼──────┬──────────▼───┐
           │ SUCCESS         │ FAILURE         │ TIMEOUT      │
           │                 │                 │              │
        ┌──▼─────────────┐ ┌──▼────────────┐ ┌──▼───────────┐
        │ Mark as Success│ │ Mark as Failed│ │ Mark as      │
        │ Update stats   │ │ Increment     │ │ Timeout      │
        │ job_status=    │ │ retry_count   │ │ max_retries? │
        │ COMPLETED      │ │               │ │ exceeded?    │
        └────────┬───────┘ └──────┬────────┘ └──┬────┬──────┘
                 │                │             │YES │ NO
                 │                │             │    │
            ┌────▼────────┐  ┌────▼──────────┐ │  ┌─▼──────┐
            │ Recurring?  │  │ Retry logic:  │ │  │ Schedule
            └──┬─────┬────┘  │ - Wait delay  │ │  │ Retry
               │YES  │NO     │ - Update next │ │  └────────┘
               │     │       │   exec time   │ │
               │     │       │ - Mark SCHED  │ │
            ┌──▼──┐┌─▼──┐   └────┬──────────┘ │
            │Calc ││Done│        │            │
            │next │└────┘    ┌───▼────────┐   │
            │time │          │Max retries?│   │
            └──┬──┘          └──┬──┬──────┘   │
               │                │  │ YES      │
               │                │  └─────────►│
               │                │            ├─▼──────────┐
            ┌──▼──────────────┐ │            │ Mark FAIL  │
            │Update next_exec │ │            │ Send alert │
            │Mark SCHEDULED   │ │            └────────────┘
            └────────┬────────┘ │
                     │          │
                  ┌──▼──────────▼─┐
                  │ Log Execution │
                  │ Update DB     │
                  └───────────────┘
```

### 3. Authentication Flow

```
┌──────────┐
│ User     │
└────┬─────┘
     │ Credentials (username/password)
     ▼
┌──────────────────────────────┐
│ POST /api/auth/login         │
└──────┬───────────────────────┘
       │
   ┌───▼────────────────────────────┐
   │ AuthController.login()         │
   └───┬────────────────────────────┘
       │
   ┌───▼─────────────────────────┐
   │ AuthService.login()         │
   │ - Find user by username     │
   └───┬─────────────────────────┘
       │
   ┌───▼─────────────────┐
   │ User exists?        │
   └──┬────────┬─────────┘
      │ YES    │ NO
      │        └──────────▶ Throw UsernameNotFoundException
      │
   ┌──▼──────────────────────┐
   │ AuthenticationManager   │
   │ .authenticate()         │
   │ Validate password       │
   └──┬───────────┬──────────┘
      │ VALID     │ INVALID
      │           └─────────▶ Throw BadCredentialsException
      │
   ┌──▼──────────────────────┐
   │ JwtTokenProvider        │
   │ .generateToken()        │
   │ Create JWT token        │
   └──┬──────────────────────┘
      │
   ┌──▼──────────────────────┐
   │ Return AuthResponseDto  │
   │ - token (JWT)           │
   │ - username              │
   │ - email                 │
   │ - userId                │
   └──────────────────────────┘
       │
       ▼
   ┌──────────────┐
   │ Client       │
   │ Stores token │
   │ in header    │
   └──────────────┘
```

### 4. Job Monitoring Flow

```
┌──────────────────────────┐
│ GET /api/jobs/:id        │
│ (with JWT token)         │
└────┬─────────────────────┘
     │
 ┌───▼───────────────────────────┐
 │ JwtAuthenticationFilter       │
 │ - Extract token from header   │
 │ - Validate token              │
 │ - Set authentication context  │
 └───┬───────────────────────────┘
     │
 ┌───▼──────────────────┐
 │ Valid token?         │
 └──┬────────┬──────────┘
    │ YES    │ NO
    │        └──────────▶ Return 401 Unauthorized
    │
 ┌──▼───────────────────────┐
 │ JobController.getJobById │
 └──┬───────────────────────┘
    │
 ┌──▼──────────────────────┐
 │ JobService.getJobById() │
 │ - Fetch from DB         │
 │ - User authorization    │
 └──┬──────────────────────┘
    │
 ┌──▼──────────────┐
 │ Own job?        │
 └──┬────┬─────────┘
    │YES │ NO
    │    └───────────▶ Throw AccessDeniedException
    │
 ┌──▼────────────────────┐
 │ Convert to JobDto     │
 │ Include:              │
 │ - Status              │
 │ - Execution history   │
 │ - Retry count         │
 │ - Statistics          │
 └──┬────────────────────┘
    │
 ┌──▼──────────────────┐
 │ Return JobDto       │
 │ HTTP 200 OK         │
 └─────────────────────┘
```

---

## Technical Stack

| Component             | Technology       | Version |
| --------------------- | ---------------- | ------- |
| **Language**          | Java             | 17+     |
| **Framework**         | Spring Boot      | 3.2.0   |
| **Build Tool**        | Maven            | 3.8+    |
| **Database**          | PostgreSQL       | 12+     |
| **Scheduling**        | Quartz Scheduler | 2.3.2   |
| **ORM**               | Hibernate/JPA    | 6.x     |
| **Authentication**    | JWT (JJWT)       | 0.12.3  |
| **API Documentation** | Swagger/OpenAPI  | 3.0     |
| **Object Mapping**    | ModelMapper      | 3.x     |
| **Security**          | Spring Security  | 6.x     |
| **Logging**           | SLF4J/Logback    | Latest  |
| **Container**         | Docker           | Latest  |

---

## Installation & Setup

### Prerequisites

- Java **21** or higher
- Maven 3.8 or higher
- PostgreSQL 12 or higher
- Git

---

## Running Locally

### Step 1: Clone the Repository

```bash
git clone https://github.com/yourusername/chronos.git
cd chronos/backend   # <-- all commands below must be run from this directory
```

> **Important:** The `pom.xml` is inside `backend/`. Every Maven and Java command in this guide must be executed from the `chronos/backend/` directory. Running them from the parent `chronos/` folder will result in a *"no POM in this directory"* error.

### Step 2: Start PostgreSQL & Create the Database

```bash
# macOS (Homebrew)
brew services start postgresql

# Create the database (default credentials: postgres / postgres)
createdb -U postgres chronos_db
```

If your PostgreSQL username or password differs from the defaults, update `src/main/resources/application.yml`:

```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/chronos_db
    username: <your-username>
    password: <your-password>
```

### Step 3: Configure the JWT Secret (optional for local dev)

The default secret in `application.yml` is a placeholder. For local development it can stay as-is. **Change it before deploying to any shared environment.**

```yaml
spring:
  security:
    jwt:
      secret: your-secret-key-change-this-in-production-with-a-long-random-key
      expiration: 86400000 # 24 hours in milliseconds
```

### Step 4: Build the Project

```bash
# Full build with tests
mvn clean install

# Faster build — skip tests
mvn clean install -DskipTests
```

### Step 5: Run the Application

```bash
# Using Maven Spring Boot plugin
mvn spring-boot:run

# Or run the packaged JAR directly
java -jar target/job-scheduler-1.0.0.jar
```

The application starts on **port 8081** with context path `/api`.

### Step 6: Verify the Application is Running

```bash
# Health check — returns the OpenAPI spec if the server is up
curl http://localhost:8081/api/v3/api-docs

# Open interactive Swagger UI in your browser
open http://localhost:8081/api/swagger-ui.html
```

### Step 7: Run with Docker Compose (alternative)

```bash
# Starts PostgreSQL + the Spring Boot app together
docker-compose up --build
```

---

### Quick Reference

| Resource         | URL                                         |
| ---------------- | ------------------------------------------- |
| Base API         | `http://localhost:8081/api`                 |
| Swagger UI       | `http://localhost:8081/api/swagger-ui.html` |
| OpenAPI Docs     | `http://localhost:8081/api/v3/api-docs`     |
| Application logs | `logs/chronos-scheduler.log`                |

---

## API Documentation

### Base URL

```
http://localhost:8081/api
```

### Authentication Endpoints

#### Register User

```http
POST /auth/register
Content-Type: application/json

{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "securePassword123"
}

Response: 201 Created
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "token": "eyJhbGciOiJIUzUxMiJ9...",
    "username": "john_doe",
    "email": "john@example.com",
    "userId": 1
  }
}
```

#### Login

```http
POST /auth/login
Content-Type: application/json

{
  "username": "john_doe",
  "password": "securePassword123"
}

Response: 200 OK
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzUxMiJ9...",
    "username": "john_doe",
    "email": "john@example.com",
    "userId": 1
  }
}
```

### Job Management Endpoints

#### Create Job

```http
POST /jobs
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "name": "Daily Email Report",
  "description": "Send daily sales report",
  "jobType": "EMAIL",
  "jobPayload": "{\"recipient\": \"admin@example.com\", \"subject\": \"Daily Report\", \"body\": \"Sales Summary\"}",
  "frequency": "DAILY",
  "scheduledTime": "2024-04-19T10:00:00",
  "maxRetries": 3,
  "retryDelaySeconds": 60
}

Response: 201 Created
{
  "success": true,
  "message": "Job created successfully",
  "data": {
    "id": 1,
    "name": "Daily Email Report",
    "status": "SCHEDULED",
    "nextExecutionTime": "2024-04-19T10:00:00",
    ...
  }
}
```

#### Get All Jobs

```http
GET /jobs?page=0&size=10
Authorization: Bearer <JWT_TOKEN>

Response: 200 OK
{
  "success": true,
  "message": "Jobs retrieved successfully",
  "data": {
    "content": [...],
    "totalElements": 5,
    "totalPages": 1
  }
}
```

#### Get Job Details

```http
GET /jobs/{jobId}
Authorization: Bearer <JWT_TOKEN>

Response: 200 OK
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Daily Email Report",
    "status": "SCHEDULED",
    ...
  }
}
```

#### Update Job

```http
PUT /jobs/{jobId}
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "name": "Updated Job Name",
  "description": "Updated description",
  ...
}

Response: 200 OK
```

#### Cancel Job

```http
POST /jobs/{jobId}/cancel
Authorization: Bearer <JWT_TOKEN>

Response: 200 OK
{
  "success": true,
  "message": "Job cancelled successfully"
}
```

#### Pause Job

```http
POST /jobs/{jobId}/pause
Authorization: Bearer <JWT_TOKEN>

Response: 200 OK
```

#### Resume Job

```http
POST /jobs/{jobId}/resume
Authorization: Bearer <JWT_TOKEN>

Response: 200 OK
```

#### Delete Job

```http
DELETE /jobs/{jobId}
Authorization: Bearer <JWT_TOKEN>

Response: 200 OK
```

#### Get Jobs by Status

```http
GET /jobs/status/{status}?page=0&size=10
Authorization: Bearer <JWT_TOKEN>

Response: 200 OK
```

#### Get Job Statistics

```http
GET /jobs/statistics
Authorization: Bearer <JWT_TOKEN>

Response: 200 OK
{
  "success": true,
  "data": {
    "totalJobs": 5,
    "scheduledJobs": 2,
    "runningJobs": 0,
    "completedJobs": 2,
    "failedJobs": 1
  }
}
```

### Job Execution Endpoints

#### Get Execution History

```http
GET /jobs/{jobId}/executions?page=0&size=10
Authorization: Bearer <JWT_TOKEN>

Response: 200 OK
{
  "success": true,
  "data": {
    "content": [
      {
        "id": 1,
        "jobId": 1,
        "status": "SUCCESS",
        "startedAt": "2024-04-19T10:00:00",
        "completedAt": "2024-04-19T10:00:05",
        "executionTimeMs": 5000,
        "output": "Email sent successfully"
      }
    ]
  }
}
```

#### Get Executions by Status

```http
GET /jobs/{jobId}/executions/status/{status}?page=0&size=10
Authorization: Bearer <JWT_TOKEN>

Response: 200 OK
```

#### Get Latest Execution

```http
GET /jobs/{jobId}/executions/latest
Authorization: Bearer <JWT_TOKEN>

Response: 200 OK
{
  "success": true,
  "data": {
    "id": 1,
    "status": "SUCCESS",
    ...
  }
}
```

---

## Usage Examples

### Example 1: Create a Daily Email Job

```bash
# Step 1: Register user
curl -X POST http://localhost:8081/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "email": "admin@example.com",
    "password": "Admin@123"
  }'

# Step 2: Login and get token
TOKEN=$(curl -X POST http://localhost:8081/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "Admin@123"
  }' | jq -r '.data.token')

# Step 3: Create daily email job
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Daily Sales Report",
    "description": "Send daily sales summary to management",
    "jobType": "EMAIL",
    "jobPayload": "{\"recipient\": \"manager@example.com\", \"subject\": \"Daily Sales Report\", \"body\": \"Check attached report\"}",
    "frequency": "DAILY",
    "scheduledTime": "2024-04-20T09:00:00",
    "maxRetries": 3,
    "retryDelaySeconds": 300
  }'
```

### Example 2: Create a Custom Cron-Based Job

```bash
# Create job with custom cron expression (runs at 2 AM every day)
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Database Backup",
    "description": "Daily database backup at 2 AM",
    "jobType": "DATABASE_MAINTENANCE",
    "jobPayload": "{\"database\": \"production\", \"type\": \"BACKUP\"}",
    "frequency": "CUSTOM",
    "cronExpression": "0 2 * * *",
    "maxRetries": 2,
    "retryDelaySeconds": 600
  }'
```

### Example 3: Monitor Job Execution

```bash
# Get job statistics
curl -X GET http://localhost:8081/api/jobs/statistics \
  -H "Authorization: Bearer $TOKEN"

# Get execution history for a specific job
curl -X GET http://localhost:8081/api/jobs/1/executions?page=0&size=20 \
  -H "Authorization: Bearer $TOKEN"

# Get latest execution details
curl -X GET http://localhost:8081/api/jobs/1/executions/latest \
  -H "Authorization: Bearer $TOKEN"
```

---

## Database Schema

### Users Table

```sql
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(255) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);
```

### Jobs Table

```sql
CREATE TABLE jobs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    name VARCHAR(255) NOT NULL,
    description VARCHAR(1000),
    job_type VARCHAR(100) NOT NULL,
    job_payload TEXT NOT NULL,
    status VARCHAR(50) NOT NULL,
    frequency VARCHAR(50) NOT NULL,
    cron_expression VARCHAR(255),
    scheduled_time TIMESTAMP,
    next_execution_time TIMESTAMP,
    last_execution_time TIMESTAMP,
    retry_count INTEGER,
    max_retries INTEGER,
    retry_delay_seconds BIGINT,
    last_failure_time TIMESTAMP,
    last_failure_reason VARCHAR(2000),
    total_executions INTEGER,
    successful_executions INTEGER,
    failed_executions INTEGER,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);
```

### Job Executions Table

```sql
CREATE TABLE job_executions (
    id BIGSERIAL PRIMARY KEY,
    job_id BIGINT NOT NULL,
    status VARCHAR(50) NOT NULL,
    started_at TIMESTAMP NOT NULL,
    completed_at TIMESTAMP,
    execution_time_ms BIGINT,
    output VARCHAR(4000),
    error_message VARCHAR(4000),
    retry_attempt INTEGER,
    is_retried BOOLEAN
);
```

---

## Design Decisions

### 1. **Quartz Scheduler**

- **Why**: Widely-used, production-grade scheduler with persistent storage support
- **Benefits**: Clustering support, recovery mechanisms, flexible scheduling
- **Alternative Considered**: Spring Scheduling (less scalable for distributed systems)

### 2. **PostgreSQL Database**

- **Why**: ACID compliance, strong relational model, excellent for job scheduling use cases
- **Benefits**: Reliable transactions, powerful querying, excellent indexing support
- **Alternative Considered**: MongoDB (eventual consistency not suitable for job tracking)

### 3. **JWT Authentication**

- **Why**: Stateless, scalable, suitable for distributed systems
- **Benefits**: No session storage needed, easy to scale horizontally
- **Alternative Considered**: Session-based auth (requires shared session storage in distributed setup)

### 4. **Flyway for Database Migration**

- **Why**: Version control for schema changes, reproducible deployments
- **Benefits**: Easy rollbacks, clear migration history
- **Alternative Considered**: Liquibase (more complex for this use case)

### 5. **Separate Execution Records**

- **Why**: Historical tracking and audit trail
- **Benefits**: Can analyze job performance trends, debug issues
- **Trade-off**: Increased storage but worth it for observability

### 6. **User Isolation**

- **Why**: Security and data privacy
- **Benefits**: Users can only access their own jobs
- **Implementation**: Every query filtered by user_id

### 7. **Automatic Retry with Exponential Backoff**

- **Why**: Handle transient failures gracefully
- **Benefits**: Reduces manual intervention, improves reliability
- **Configuration**: Configurable retry count and delay

---

## Scalability Considerations

### Horizontal Scalability

```
┌─────────────────────────────────────────────────────┐
│              Load Balancer (Nginx/HAProxy)          │
└──────────────────┬──────────────────────────────────┘
                   │
    ┌──────────────┼──────────────┐
    │              │              │
┌───▼───┐      ┌───▼───┐     ┌───▼───┐
│ App 1 │      │ App 2 │     │ App 3 │
│:8080  │      │:8081  │     │:8082  │
└───┬───┘      └───┬───┘     └───┬───┘
    │              │              │
    └──────────────┼──────────────┘
                   │
                PostgreSQL
              (Single Source
               of Truth)
                   │
         Quartz Scheduler
        (Cluster-aware)
```

### Scaling Strategies

1. **Stateless Application Servers**
   - No local job state
   - Can add/remove instances dynamically
   - Load balancer distributes requests

2. **Database Connection Pooling**
   - HikariCP for efficient connection management
   - Configurable pool size based on load

3. **Quartz Clustering**
   - Multiple Quartz instances coordinate via database
   - Automatic failover if node goes down
   - Each job runs on only one node

4. **Caching Layer** (Optional)
   - Redis for session/job metadata caching
   - Reduces database load for frequently accessed jobs

5. **Async Job Processing**
   - Non-blocking job submission
   - Message queue for reliable delivery

---

## Performance Optimization

### Database Optimization

- Indexes on `user_id`, `status`, `next_execution_time`
- Batch job queries with pagination
- Connection pooling with optimal pool size

### Scheduling Optimization

- Quartz job coalescing to prevent too many triggers
- Configurable thread pool size (default: 10)
- JDBC-based job store for durability

### Caching Strategy

- Cache job configurations in memory
- Invalidate cache on updates
- TTL-based expiration

---

## Monitoring & Logging

### Log Levels

- **DEBUG**: Job scheduling details, execution flow
- **INFO**: Job creation, successful executions, important state changes
- **WARN**: Retry attempts, high failure rates
- **ERROR**: Job failures, database errors, system exceptions

### Metrics to Monitor

- Job success rate
- Average execution time per job type
- Failed job count and reasons
- System health (Quartz scheduler status)
- Database connection pool utilization

---

## Future Enhancements

1. **Webhook Notifications**
   - Send alerts on job completion/failure

2. **Job Dependencies**
   - Run job B only after job A completes

3. **Distributed Tracing**
   - OpenTelemetry integration for request tracing

4. **Advanced Monitoring Dashboard**
   - Real-time metrics and analytics
   - Job performance trends

5. **Multi-tenant Support**
   - Organization-level job management

6. **Job Templates**
   - Pre-configured job templates for quick creation

7. **API Rate Limiting**
   - Prevent abuse and ensure fair usage

8. **S3/Cloud Storage Integration**
   - Store large job outputs

---

## Troubleshooting

### Common Issues

#### 1. Database Connection Failed

```
Error: org.postgresql.util.PSQLException: Connection refused
Solution: Ensure PostgreSQL is running on localhost:5432
         Check credentials in application.yml
```

#### 2. Quartz Scheduler Not Starting

```
Error: org.quartz.SchedulerException
Solution: Ensure Quartz tables are created (Flyway migration ran)
         Check database user has DDL permissions
```

#### 3. Job Not Executing

```
Error: Job not executing at scheduled time
Solution: Check job status is SCHEDULED
         Verify next_execution_time is correct
         Check application logs for errors
         Verify Quartz scheduler thread pool is not exhausted
```

#### 4. JWT Token Validation Fails

```
Error: 401 Unauthorized
Solution: Ensure token is in "Bearer <token>" format
         Check token expiration time
         Verify secret key matches in JwtTokenProvider
```

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## Support

For support, email support@chronos-scheduler.com or open an issue on GitHub.

---

## Changelog

### Version 1.0.0 (Release)

- Initial release
- Core job scheduling functionality
- JWT authentication
- RESTful API
- PostgreSQL backend
- Quartz integration

---

## Acknowledgments

- Spring Boot Framework
- Quartz Scheduler
- PostgreSQL Community
- All contributors
