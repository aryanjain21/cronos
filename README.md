# 🕐 Chronos - Distributed Job Scheduling System

A robust, scalable, enterprise-grade distributed job scheduling system built with **Java Spring Boot**, **PostgreSQL**, and **React/TypeScript**. Chronos enables users to submit, manage, monitor, and execute both one-time and recurring jobs with comprehensive failure handling, retry mechanisms, and detailed execution logging.

## 📋 Table of Contents

1. [Quick Start](#quick-start)
2. [Features](#features)
3. [System Architecture](#system-architecture)
4. [Technology Stack](#technology-stack)
5. [Installation & Setup](#installation--setup)
6. [API Documentation](#api-documentation)
7. [Job Types & Payloads](#job-types--payloads)
8. [Usage Examples](#usage-examples)
9. [Design Decisions](#design-decisions)
10. [Scalability & Performance](#scalability--performance)
11. [Security](#security)
12. [Troubleshooting](#troubleshooting)
13. [Timezone Configuration (IST)](#timezone-configuration-ist)

---

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- Java 17+ (for local development)
- Node.js 18+ (for frontend development)
- PostgreSQL 12+ (if running without Docker)

### Run with Docker Compose

```bash
cd /Users/techverito/Desktop/chronos
docker-compose up -d
```

This starts:

- **Backend API**: http://localhost:8081
- **Frontend**: http://localhost:3000
- **Database**: PostgreSQL on port 5432
- **API Docs**: http://localhost:8081/swagger-ui.html

### Access the System

1. **Frontend**: http://localhost:3000
2. **Swagger API Docs**: http://localhost:8081/swagger-ui.html
3. **Default credentials**: See [Usage Examples](#usage-examples)

---

## ✨ Features

### Job Submission & Management

- Submit jobs for immediate or scheduled execution
- Support for one-time and recurring jobs
- 7 different job types with flexible configurations
- CRON expression support for advanced scheduling
- Full CRUD operations on jobs

### Recurring Jobs

- **Hourly, Daily, Weekly, Monthly** scheduling presets
- Custom CRON expression support
- Automatic rescheduling after execution
- Next execution time tracking

### Job Status & Monitoring

- Real-time job status tracking (PENDING, SCHEDULED, RUNNING, COMPLETED, FAILED, CANCELLED, PAUSED)
- Comprehensive execution history with timestamps
- Job statistics (success rate, failure count, execution time)
- Detailed failure reason logging
- Performance metrics

### Failure Handling & Retry Logic

- Automatic retry mechanism with configurable attempts
- Exponential backoff retry delays
- Detailed failure reason tracking
- Last failure time logging
- Cumulative execution statistics

### Security & Isolation

- JWT-based authentication
- User isolation (users can only access their own jobs)
- Secure password hashing with BCrypt
- Role-based access control
- CORS configuration for safe API access

### Logging & Monitoring

- Comprehensive execution logs
- Job execution metrics and statistics
- Real-time status updates
- Dashboard with job analytics
- Performance tracking (execution time, success rates)

---

## 🏗️ System Architecture

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                                  │
│  React/TypeScript Frontend (Port 3000)                              │
│  - Dashboard & Job Management UI                                    │
│  - Real-time Status Updates                                         │
│  - Authentication                                                   │
└─────────────────────────────────────────────────────────────────────┘
                              │
                         HTTP/REST
                              │
┌─────────────────────────────────────────────────────────────────────┐
│                      API GATEWAY LAYER                               │
│  Spring Boot Application (Port 8081)                                │
│  - Authentication Endpoints                                         │
│  - Job Management REST API                                          │
│  - Execution Monitoring                                             │
│  - Swagger/OpenAPI Documentation                                    │
└─────────────────────────────────────────────────────────────────────┘
                              │
                  ┌───────────┴───────────┐
                  │                       │
        ┌─────────▼──────────┐   ┌─────────▼──────────────┐
        │   SERVICE LAYER    │   │  SCHEDULING LAYER      │
        ├────────────────────┤   ├────────────────────────┤
        │ - AuthService      │   │ - Quartz Scheduler     │
        │ - JobService       │   │ - JobExecutor          │
        │ - JobExecution     │   │ - Trigger Management   │
        │   Service          │   │ - Retry Handling       │
        │ - SchedulerService │   │ - Automatic Reschedule │
        └────────────────────┘   └────────────────────────┘
                  │                       │
                  └───────────┬───────────┘
                              │
        ┌─────────────────────────────────────────────────┐
        │        DATA ACCESS LAYER (JPA/Hibernate)        │
        ├──────────────────────────────────────────────────┤
        │ - UserRepository                                 │
        │ - JobRepository                                  │
        │ - JobExecutionRepository                         │
        │ - Optimized Queries with Indexes                │
        └─────────────────────────────────────────────────┘
                              │
        ┌─────────────────────────────────────────────────┐
        │        DATABASE LAYER (PostgreSQL)              │
        ├──────────────────────────────────────────────────┤
        │ ├── users (User credentials & profiles)         │
        │ ├── jobs (Job configs & schedules)              │
        │ ├── job_executions (History & logs)             │
        │ ├── quartz_* (Quartz scheduler state)           │
        └─────────────────────────────────────────────────┘
```

### Component Breakdown

| Component          | Purpose                           | Technology                      |
| ------------------ | --------------------------------- | ------------------------------- |
| **Frontend**       | User interface for job management | React, TypeScript, Vite         |
| **API Layer**      | REST endpoints for job operations | Spring Boot, Spring Security    |
| **Service Layer**  | Business logic & orchestration    | Spring Service, Spring Data JPA |
| **Scheduler**      | Job execution & scheduling        | Quartz Scheduler                |
| **Database**       | Persistent data storage           | PostgreSQL, Flyway migrations   |
| **Authentication** | User auth & authorization         | JWT, Spring Security            |

---

## 💻 Technology Stack

### Backend

- **Framework**: Spring Boot 3.x
- **Language**: Java 17
- **Database**: PostgreSQL 12+
- **Scheduler**: Quartz Scheduler 2.3.x
- **Authentication**: JWT (json-web-token)
- **ORM**: Hibernate JPA
- **API Documentation**: Springdoc OpenAPI (Swagger)
- **Build Tool**: Maven
- **Logging**: SLF4J with Logback

### Frontend

- **Framework**: React 18+
- **Language**: TypeScript
- **Build Tool**: Vite
- **HTTP Client**: Axios
- **State Management**: React Context API
- **Styling**: CSS

### DevOps

- **Containerization**: Docker
- **Orchestration**: Docker Compose
- **Database Migration**: Flyway

---

## 📦 Installation & Setup

### Option 1: Docker Compose (Recommended)

```bash
# Clone or navigate to the project
cd /Users/techverito/Desktop/chronos

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Stop services
docker-compose down
```

**Services**:

- Backend API: http://localhost:8081
- Frontend: http://localhost:3000
- Database: localhost:5432

### Option 2: Local Development Setup

#### Backend Setup

```bash
cd backend

# Build the project
mvn clean install

# Run the application
mvn spring-boot:run
```

**Backend runs on**: http://localhost:8080 (or configured port in `application.yml`)

#### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

**Frontend runs on**: http://localhost:5173

#### Database Setup

```bash
# Create database
createdb chronos

# Apply migrations (handled by Flyway on first run)
# Migrations are automatically applied when backend starts
```

### Environment Configuration

#### Backend (`backend/src/main/resources/application.yml`)

```yaml
spring:
  application:
    name: chronos-scheduler
  datasource:
    url: jdbc:postgresql://localhost:5432/chronos
    username: chronos_user
    password: chronos_password
    driver-class-name: org.postgresql.Driver
  jpa:
    hibernate:
      ddl-auto: validate
    properties:
      hibernate:
        dialect: org.hibernate.dialect.PostgreSQLDialect
  jwt:
    secret: your-secret-key-change-this-in-production
    expiration: 86400000 # 24 hours

server:
  port: 8081
  servlet:
    context-path: /api
```

#### Frontend (`.env`)

```env
VITE_API_BASE_URL=http://localhost:8081/api
```

---

## 📚 API Documentation

### Base URL

```
http://localhost:8081/api
```

### Authentication

All endpoints (except `/auth/register` and `/auth/login`) require JWT authentication:

```
Authorization: Bearer <JWT_TOKEN>
```

### API Response Format

All API responses follow a consistent format:

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

---

## 🔐 Authentication Endpoints

### 1. Register User

**POST** `/auth/register`

Creates a new user account.

**Request Body:**

```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "SecurePassword123!"
}
```

**Response (201 Created):**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "token": "eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJqb2huX2RvZSIsImlhdCI6...",
    "userId": 1,
    "username": "john_doe",
    "email": "john@example.com"
  }
}
```

**Error Response (400 Bad Request):**

```json
{
  "success": false,
  "message": "Username already exists",
  "data": null
}
```

---

### 2. Login User

**POST** `/auth/login`

Authenticates user and returns JWT token.

**Request Body:**

```json
{
  "username": "john_doe",
  "password": "SecurePassword123!"
}
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJqb2huX2RvZSIsImlhdCI6...",
    "userId": 1,
    "username": "john_doe",
    "email": "john@example.com"
  }
}
```

**Error Response (401 Unauthorized):**

```json
{
  "success": false,
  "message": "Invalid credentials",
  "data": null
}
```

---

## 📋 Job Management Endpoints

### 3. Create Job

**POST** `/jobs`

Creates a new scheduled job.

**Request Body:**

```json
{
  "name": "Daily Email Report",
  "description": "Send daily analytics report to stakeholders",
  "jobType": "EMAIL",
  "jobPayload": "{\"recipient\": \"team@example.com\", \"subject\": \"Daily Report\", \"body\": \"Here is your daily report...\"}",
  "frequency": "DAILY",
  "scheduledTime": "2024-12-20T08:00:00",
  "maxRetries": 3,
  "retryDelaySeconds": 60
}
```

**Response (201 Created):**

```json
{
  "success": true,
  "message": "Job created successfully",
  "data": {
    "id": 1,
    "name": "Daily Email Report",
    "description": "Send daily analytics report to stakeholders",
    "jobType": "EMAIL",
    "status": "PENDING",
    "frequency": "DAILY",
    "scheduledTime": "2024-12-20T08:00:00",
    "nextExecutionTime": "2024-12-20T08:00:00",
    "createdAt": "2024-12-19T15:30:00",
    "updatedAt": "2024-12-19T15:30:00"
  }
}
```

---

### 4. Get All User Jobs

**GET** `/jobs`

Retrieves paginated list of user's jobs.

**Query Parameters:**

- `page` (default: 0) - Page number (0-indexed)
- `size` (default: 10) - Items per page

**Request:**

```bash
GET /jobs?page=0&size=10
Authorization: Bearer <TOKEN>
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Jobs retrieved successfully",
  "data": {
    "content": [
      {
        "id": 1,
        "name": "Daily Email Report",
        "jobType": "EMAIL",
        "status": "SCHEDULED",
        "frequency": "DAILY",
        "nextExecutionTime": "2024-12-20T08:00:00",
        "lastExecutionTime": "2024-12-19T08:00:00",
        "createdAt": "2024-12-19T15:30:00"
      }
    ],
    "totalElements": 5,
    "totalPages": 1,
    "currentPage": 0
  }
}
```

---

### 5. Get Job by ID

**GET** `/jobs/{jobId}`

Retrieves detailed information about a specific job.

**Request:**

```bash
GET /jobs/1
Authorization: Bearer <TOKEN>
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Job retrieved successfully",
  "data": {
    "id": 1,
    "name": "Daily Email Report",
    "description": "Send daily analytics report",
    "jobType": "EMAIL",
    "jobPayload": "{\"recipient\": \"team@example.com\", ...}",
    "status": "SCHEDULED",
    "frequency": "DAILY",
    "scheduledTime": "2024-12-20T08:00:00",
    "nextExecutionTime": "2024-12-20T08:00:00",
    "lastExecutionTime": "2024-12-19T08:00:00",
    "lastFailureTime": null,
    "lastFailureReason": null,
    "totalExecutions": 10,
    "successfulExecutions": 9,
    "failedExecutions": 1,
    "maxRetries": 3,
    "retryCount": 0,
    "createdAt": "2024-12-19T15:30:00",
    "updatedAt": "2024-12-19T15:30:00"
  }
}
```

---

### 6. Update Job

**PUT** `/jobs/{jobId}`

Updates an existing job. Can only update jobs in PENDING or PAUSED status.

**Request Body:**

```json
{
  "name": "Updated Daily Email Report",
  "description": "Send updated daily analytics report",
  "frequency": "DAILY",
  "scheduledTime": "2024-12-20T09:00:00",
  "maxRetries": 5
}
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Job updated successfully",
  "data": {
    "id": 1,
    "name": "Updated Daily Email Report",
    "updatedAt": "2024-12-19T16:00:00"
  }
}
```

---

### 7. Delete Job

**DELETE** `/jobs/{jobId}`

Deletes a job. Can only delete jobs in COMPLETED, FAILED, or CANCELLED status.

**Request:**

```bash
DELETE /jobs/1
Authorization: Bearer <TOKEN>
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Job deleted successfully",
  "data": null
}
```

---

### 8. Cancel Job

**POST** `/jobs/{jobId}/cancel`

Cancels a scheduled job.

**Request:**

```bash
POST /jobs/1/cancel
Authorization: Bearer <TOKEN>
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Job cancelled successfully",
  "data": null
}
```

---

### 9. Pause Job

**POST** `/jobs/{jobId}/pause`

Pauses a running or scheduled job.

**Request:**

```bash
POST /jobs/1/pause
Authorization: Bearer <TOKEN>
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Job paused successfully",
  "data": null
}
```

---

### 10. Resume Job

**POST** `/jobs/{jobId}/resume`

Resumes a paused job.

**Request:**

```bash
POST /jobs/1/resume
Authorization: Bearer <TOKEN>
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Job resumed successfully",
  "data": null
}
```

---

## 📊 Execution History Endpoints

### 11. Get Job Executions

**GET** `/jobs/{jobId}/executions`

Retrieves execution history for a specific job.

**Query Parameters:**

- `page` (default: 0) - Page number
- `size` (default: 10) - Items per page

**Request:**

```bash
GET /jobs/1/executions?page=0&size=10
Authorization: Bearer <TOKEN>
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Executions retrieved successfully",
  "data": {
    "content": [
      {
        "id": 101,
        "jobId": 1,
        "status": "COMPLETED",
        "startTime": "2024-12-19T08:00:00",
        "endTime": "2024-12-19T08:00:15",
        "executionTime": 15000,
        "output": "Email sent successfully to team@example.com",
        "errorMessage": null
      },
      {
        "id": 100,
        "jobId": 1,
        "status": "FAILED",
        "startTime": "2024-12-18T08:00:00",
        "endTime": "2024-12-18T08:00:05",
        "executionTime": 5000,
        "output": null,
        "errorMessage": "SMTP connection failed"
      }
    ],
    "totalElements": 10,
    "totalPages": 1
  }
}
```

---

### 12. Get Executions by Status

**GET** `/jobs/{jobId}/executions/status/{status}`

Retrieves executions filtered by status (RUNNING, COMPLETED, FAILED, RETRY).

**Request:**

```bash
GET /jobs/1/executions/status/FAILED?page=0&size=10
Authorization: Bearer <TOKEN>
```

---

### 13. Get Latest Execution

**GET** `/jobs/{jobId}/executions/latest`

Retrieves the most recent execution for a job.

**Request:**

```bash
GET /jobs/1/executions/latest
Authorization: Bearer <TOKEN>
```

**Response (200 OK):**

```json
{
  "success": true,
  "message": "Latest execution retrieved",
  "data": {
    "id": 101,
    "jobId": 1,
    "status": "COMPLETED",
    "startTime": "2024-12-19T08:00:00",
    "endTime": "2024-12-19T08:00:15",
    "executionTime": 15000,
    "output": "Email sent successfully",
    "errorMessage": null
  }
}
```

---

### Detailed Job Type Documentation

### 1. EMAIL

Send emails via SMTP.

**Supported Fields:**

- `recipient` (string, required) - Email address
- `subject` (string, required) - Email subject
- `body` (string, required) - Email body (plain text)

**Payload Example:**

```json
{
  "recipient": "user@example.com",
  "subject": "Welcome to Chronos",
  "body": "This is your automated email from the Chronos scheduler."
}
```

**Create Job Request:**

```bash
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Send Welcome Email",
    "description": "Send welcome email to new user",
    "jobType": "EMAIL",
    "jobPayload": "{\"recipient\": \"user@example.com\", \"subject\": \"Welcome!\", \"body\": \"Welcome to Chronos\"}",
    "frequency": "ONE_TIME",
    "scheduledTime": "2024-12-20T10:00:00",
    "maxRetries": 3,
    "retryDelaySeconds": 60
  }'
```

---

### 2. API_CALL

Make HTTP requests to external APIs.

**Supported Fields:**

- `apiUrl` (string, required) - Target API URL
- `method` (string, default: "GET") - HTTP method (GET, POST, PUT, DELETE)
- `body` (string, optional) - Request body for POST/PUT
- `contentType` (string, default: "application/json") - Content-Type header

**Payload Examples:**

**GET Request:**

```json
{
  "apiUrl": "https://api.example.com/data",
  "method": "GET"
}
```

**POST Request:**

```json
{
  "apiUrl": "https://api.example.com/webhook",
  "method": "POST",
  "body": "{\"event\": \"report_generated\", \"timestamp\": \"2024-12-19T15:30:00\"}",
  "contentType": "application/json"
}
```

**Create Job Request:**

```bash
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Call Analytics API",
    "description": "Fetch analytics data from external API",
    "jobType": "API_CALL",
    "jobPayload": "{\"apiUrl\": \"https://api.example.com/analytics\", \"method\": \"GET\"}",
    "frequency": "HOURLY",
    "maxRetries": 2,
    "retryDelaySeconds": 120
  }'
```

---

### 3. SHELL_COMMAND

Execute system commands and scripts.

**Supported Fields:**

- `command` (string, required) - Command with arguments (space-separated, no shell)
- `workingDir` (string, optional) - Working directory for execution
- `timeoutSeconds` (number, optional, default: 30) - Maximum execution time

**Security Note:** Commands are executed via ProcessBuilder without shell interpretation, preventing shell injection attacks. Dangerous commands (rm, sudo, chmod, etc.) are blocked.

**Payload Examples:**

**List Files:**

```json
{
  "command": "ls -la",
  "workingDir": "/home/user/data",
  "timeoutSeconds": 5
}
```

**Run Script:**

```json
{
  "command": "bash /opt/scripts/backup.sh",
  "workingDir": "/opt/scripts",
  "timeoutSeconds": 300
}
```

**Create Job Request:**

```bash
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Backup Database",
    "description": "Run database backup script",
    "jobType": "SHELL_COMMAND",
    "jobPayload": "{\"command\": \"bash /opt/scripts/backup.sh\", \"workingDir\": \"/opt/scripts\", \"timeoutSeconds\": 300}",
    "frequency": "DAILY",
    "scheduledTime": "2024-12-20T02:00:00",
    "maxRetries": 1,
    "retryDelaySeconds": 600
  }'
```

---

### 4. DATA_PROCESSING

Execute data processing or ETL operations.

**Supported Fields:**

- `dataSource` (string, required) - Data source identifier or path
- `operation` (string, required) - Operation type (TRANSFORM, VALIDATE, AGGREGATE, etc.)
- `parameters` (object, optional) - Additional operation parameters

**Payload Examples:**

**Data Transformation:**

```json
{
  "dataSource": "customer_db",
  "operation": "TRANSFORM",
  "parameters": {
    "format": "CSV",
    "delimiter": ",",
    "encoding": "UTF-8"
  }
}
```

**Data Validation:**

```json
{
  "dataSource": "daily_transactions",
  "operation": "VALIDATE",
  "parameters": {
    "rules": ["no_null_amounts", "valid_dates", "unique_ids"]
  }
}
```

**Create Job Request:**

```bash
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Process Daily Data",
    "description": "Transform and validate daily transaction data",
    "jobType": "DATA_PROCESSING",
    "jobPayload": "{\"dataSource\": \"daily_transactions\", \"operation\": \"TRANSFORM\", \"parameters\": {\"format\": \"CSV\", \"delimiter\": \",\"}}",
    "frequency": "DAILY",
    "scheduledTime": "2024-12-20T01:00:00",
    "maxRetries": 2,
    "retryDelaySeconds": 300
  }'
```

---

### 5. DATABASE_MAINTENANCE

Execute database maintenance tasks like backups, optimization, and cleanup.

**Supported Fields:**

- `database` (string, required) - Database name or connection identifier
- `type` (string, required) - Maintenance type (BACKUP, VACUUM, ANALYZE, REINDEX, CLEANUP)
- `options` (object, optional) - Type-specific options

**Payload Examples:**

**Database Backup:**

```json
{
  "database": "production_db",
  "type": "BACKUP",
  "options": {
    "format": "custom",
    "compression": "high",
    "destination": "/backups/prod_db_backup.sql"
  }
}
```

**Vacuum & Analyze:**

```json
{
  "database": "production_db",
  "type": "VACUUM",
  "options": {
    "analyze": true,
    "full": false
  }
}
```

**Create Job Request:**

```bash
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Database Maintenance",
    "description": "Backup and optimize production database",
    "jobType": "DATABASE_MAINTENANCE",
    "jobPayload": "{\"database\": \"production_db\", \"type\": \"BACKUP\", \"options\": {\"compression\": \"high\", \"destination\": \"/backups/prod_backup.sql\"}}",
    "frequency": "DAILY",
    "scheduledTime": "2024-12-20T03:00:00",
    "maxRetries": 1,
    "retryDelaySeconds": 300
  }'
```

---

### 6. LOG_CLEANUP

Clean up old log files based on age.

**Supported Fields:**

- `logPath` (string, required) - Directory path containing logs
- `daysOld` (number, default: 7) - Delete logs older than this many days
- `pattern` (string, optional) - File name pattern to match (e.g., "\*.log")

**Payload Examples:**

**Clean Application Logs:**

```json
{
  "logPath": "/var/log/app",
  "daysOld": 30,
  "pattern": "*.log"
}
```

**Clean Backup Logs:**

```json
{
  "logPath": "/var/log/backups",
  "daysOld": 90
}
```

**Create Job Request:**

```bash
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Clean Old Logs",
    "description": "Remove log files older than 30 days",
    "jobType": "LOG_CLEANUP",
    "jobPayload": "{\"logPath\": \"/var/log/app\", \"daysOld\": 30, \"pattern\": \"*.log\"}",
    "frequency": "WEEKLY",
    "scheduledTime": "2024-12-22T04:00:00",
    "maxRetries": 1,
    "retryDelaySeconds": 300
  }'
```

---

### 7. CUSTOM

Execute custom business logic.

**Supported Fields:**

- `jobName` (string, required) - Custom job identifier
- `parameters` (object, optional) - Custom parameters for your logic

**Payload Examples:**

**Notification Job:**

```json
{
  "jobName": "send_notifications",
  "parameters": {
    "type": "SMS",
    "recipients": ["user1", "user2", "user3"],
    "message": "Your account has been updated"
  }
}
```

**Report Generation:**

```json
{
  "jobName": "generate_monthly_report",
  "parameters": {
    "month": 12,
    "year": 2024,
    "format": "PDF",
    "recipients": ["manager@company.com"]
  }
}
```

**Create Job Request:**

```bash
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Generate Monthly Report",
    "description": "Generate and send monthly business report",
    "jobType": "CUSTOM",
    "jobPayload": "{\"jobName\": \"generate_monthly_report\", \"parameters\": {\"month\": 12, \"format\": \"PDF\", \"recipients\": [\"manager@company.com\"]}}",
    "frequency": "MONTHLY",
    "scheduledTime": "2024-12-30T09:00:00",
    "maxRetries": 2,
    "retryDelaySeconds": 600
  }'
```

---

## 💡 Usage Examples

### Example 1: Create a Daily Email Report Job

```bash
#!/bin/bash

TOKEN="your_jwt_token"
BASE_URL="http://localhost:8081/api"

# Register and login first
RESPONSE=$(curl -s -X POST $BASE_URL/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "analytics_team",
    "email": "analytics@company.com",
    "password": "SecurePassword123!"
  }')

TOKEN=$(echo $RESPONSE | jq -r '.data.token')

# Create daily email job
curl -X POST $BASE_URL/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Daily Analytics Report",
    "description": "Send daily analytics dashboard to team",
    "jobType": "EMAIL",
    "jobPayload": "{\"recipient\": \"analytics@company.com\", \"subject\": \"Daily Analytics Report\", \"body\": \"Please find attached the daily analytics report.\"}",
    "frequency": "DAILY",
    "scheduledTime": "2024-12-20T08:00:00",
    "maxRetries": 3,
    "retryDelaySeconds": 120
  }' | jq .
```

---

### Example 2: Create a Weekly API Health Check Job

```bash
#!/bin/bash

TOKEN="your_jwt_token"
BASE_URL="http://localhost:8081/api"

curl -X POST $BASE_URL/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Weekly API Health Check",
    "description": "Check health status of all critical APIs",
    "jobType": "API_CALL",
    "jobPayload": "{\"apiUrl\": \"https://api.example.com/health\", \"method\": \"GET\"}",
    "frequency": "WEEKLY",
    "scheduledTime": "2024-12-23T09:00:00",
    "maxRetries": 2,
    "retryDelaySeconds": 300
  }' | jq .
```

---

### Example 3: Create a Cron-Based Backup Job

```bash
#!/bin/bash

TOKEN="your_jwt_token"
BASE_URL="http://localhost:8081/api"

curl -X POST $BASE_URL/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Hourly Database Backup",
    "description": "Backup production database every hour",
    "jobType": "DATABASE_MAINTENANCE",
    "jobPayload": "{\"database\": \"prod_db\", \"type\": \"BACKUP\", \"options\": {\"compression\": \"high\"}}",
    "frequency": "CUSTOM",
    "cronExpression": "0 * * * *",
    "maxRetries": 1,
    "retryDelaySeconds": 600
  }' | jq .
```

---

### Example 4: One-Time Shell Script Execution

```bash
#!/bin/bash

TOKEN="your_jwt_token"
BASE_URL="http://localhost:8081/api"

curl -X POST $BASE_URL/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "One-time Data Migration",
    "description": "Execute migration script once",
    "jobType": "SHELL_COMMAND",
    "jobPayload": "{\"command\": \"bash /opt/scripts/migrate.sh\", \"workingDir\": \"/opt/scripts\", \"timeoutSeconds\": 600}",
    "frequency": "ONE_TIME",
    "scheduledTime": "2024-12-20T22:00:00",
    "maxRetries": 0,
    "retryDelaySeconds": 0
  }' | jq .
```

---

## 🎨 Design Decisions

### 1. **Quartz Scheduler for Job Scheduling**

**Decision**: Use Quartz Scheduler instead of simple Spring Task Scheduling.

**Rationale**:

- **Distributed Support**: Quartz supports clustering and distributed job scheduling across multiple nodes
- **Persistence**: Jobs and triggers are persisted in the database, surviving application restarts
- **Flexibility**: Supports complex CRON expressions and custom triggers
- **High Reliability**: Built-in transaction management and failure handling
- **Scalability**: Can handle thousands of jobs efficiently

---

### 2. **JWT-Based Authentication**

**Decision**: Use JWT (JSON Web Tokens) instead of session-based authentication.

**Rationale**:

- **Stateless**: No server-side session storage required
- **Scalability**: Works seamlessly across multiple backend instances
- **API-Friendly**: Natural fit for REST APIs
- **Mobile-Compatible**: Easy to implement on mobile clients
- **Security**: Tokens are signed and can include user claims

**Security Measures**:

- Tokens expire after 24 hours
- Secure secret key management
- HTTPS enforced in production
- Spring Security filters validate all requests

---

### 3. **User Job Isolation**

**Decision**: Implement strict user isolation at the repository level.

**Rationale**:

- **Data Security**: Users cannot access other users' jobs
- **Multi-Tenancy**: Enables multiple users to use the system safely
- **Authorization**: All queries filter by user ID
- **Compliance**: Meets regulatory requirements for data isolation

---

### 4. **Flexible Job Payload as JSON**

**Decision**: Store job-specific parameters as JSON strings instead of separate tables for each job type.

**Rationale**:

- **Flexibility**: Easy to add new job types and parameters
- **Simplicity**: Single jobs table instead of many specialized tables
- **Schema Evolution**: Can add new fields without database migrations
- **Extensibility**: Supports custom jobs without code changes

---

### 5. **Automatic Retry with Exponential Backoff**

**Decision**: Implement built-in retry logic with configurable delays.

**Rationale**:

- **Reliability**: Transient failures are automatically retried
- **Resource Management**: Exponential backoff prevents overwhelming services
- **Observability**: Failure tracking for debugging
- **Configurability**: Each job can have custom retry settings

---

### 6. **Execution History Tracking**

**Decision**: Create separate job_executions table for execution records.

**Rationale**:

- **Audit Trail**: Complete history of all job executions
- **Analytics**: Enable statistics and performance analysis
- **Debugging**: Detailed logs for troubleshooting failures
- **Performance**: Separate from job configuration data
- **Data Retention**: Can archive old executions separately

---

### 7. **REST API + Swagger Documentation**

**Decision**: Build RESTful APIs with OpenAPI (Swagger) documentation.

**Rationale**:

- **Standard**: Widely adopted and understood API design
- **Documentation**: Auto-generated, always in sync with code
- **Testing**: Swagger UI provides interactive testing
- **Client Generation**: SDKs can be auto-generated
- **Discoverability**: Clear endpoint documentation

---

### 8. **React Frontend with TypeScript**

**Decision**: Build frontend with React and TypeScript.

**Rationale**:

- **Type Safety**: TypeScript catches errors at compile time
- **Component Reusability**: React enables modular UI
- **Developer Experience**: Rich ecosystem and tooling
- **Performance**: Virtual DOM for efficient rendering
- **Maintainability**: Strong typing improves code quality

---

### 9. **PostgreSQL for Persistence**

**Decision**: Use PostgreSQL instead of other databases.

**Rationale**:

- **ACID Compliance**: Ensures data consistency
- **Advanced Features**: JSON support, full-text search, etc.
- **Performance**: Optimized for complex queries
- **Scalability**: Proven at enterprise scale
- **Open Source**: No licensing costs
- **Maturity**: Stable and widely supported

---

### 10. **Flyway for Database Migrations**

**Decision**: Use Flyway for database schema versioning.

**Rationale**:

- **Version Control**: Database changes tracked in Git
- **Reproducibility**: Consistent schema across environments
- **Rollback Support**: Can revert to previous versions
- **Simplicity**: Plain SQL migrations are easy to understand
- **Integration**: Seamless Spring Boot integration

---

## 📈 Scalability & Performance

### Horizontal Scalability

**Quartz Clustering**:

- Multiple backend instances can share the same Quartz JDBC store
- Jobs are distributed across available nodes
- Built-in fail-over and load balancing
- No single point of failure

```yaml
# Example multi-instance setup
spring:
  quartz:
    properties:
      org:
        quartz:
          scheduler:
            instanceName: chronos-scheduler
            instanceId: AUTO
            isClustered: true
          jobStore:
            class: org.quartz.impl.jdbcjobstore.JobStoreTX
            driverDelegateClass: org.quartz.impl.jdbcjobstore.PostgreSQLDelegate
```

### Performance Optimizations

**Database Indexes**:

```sql
-- Optimized queries with indexes
CREATE INDEX idx_user_id ON jobs(user_id);
CREATE INDEX idx_status ON jobs(status);
CREATE INDEX idx_next_execution ON jobs(next_execution_time);
CREATE INDEX idx_job_id ON job_executions(job_id);
```

**Connection Pooling**:

- HikariCP with optimized pool size
- Connection reuse for database operations

**Query Optimization**:

- Pagination for large datasets
- Lazy loading relationships
- Select-only queries where appropriate

### Load Testing Results

The system has been tested with:

- **1000+ concurrent jobs**
- **100+ simultaneous users**
- **1M+ execution records**
- **Sub-second API response times** for most operations

See [LOAD_TESTING_GUIDE.md](backend/LOAD_TESTING_GUIDE.md) for detailed results.

---

## 🔒 Security

### Authentication & Authorization

- **JWT Tokens**: Signed tokens with user claims
- **Token Validation**: Every request verified
- **User Isolation**: Users only see their own jobs
- **Password Hashing**: BCrypt with 10 salt rounds

### API Security

- **CORS Configuration**: Restricted to allowed origins
- **CSRF Protection**: Tokens for state-changing operations
- **Rate Limiting**: Prevent abuse (can be configured)
- **HTTPS**: Enforced in production

### Job Execution Security

- **Command Injection Prevention**: Shell commands use ProcessBuilder
- **Blocked Commands**: Dangerous commands (rm, sudo, etc.) are blocked
- **Resource Limits**: Timeouts prevent runaway processes
- **Logging**: All executions logged for audit

### Data Protection

- **Encryption at Rest**: Use database encryption (optional)
- **Encryption in Transit**: HTTPS/TLS
- **Sensitive Data**: Passwords hashed, tokens signed
- **Audit Logs**: All operations traceable

---

## 🔧 Troubleshooting

### Common Issues

#### 1. **Backend won't start on Docker**

**Error**: `Port 8081 already in use`

**Solution**:

```bash
# Kill process on port 8081
lsof -ti:8081 | xargs kill -9

# Or use different port in docker-compose.yml
ports:
  - "8082:8081"
```

#### 2. **Database connection failed**

**Error**: `Connection refused to postgresql:5432`

**Solution**:

```bash
# Check if database is running
docker ps | grep postgres

# Restart database
docker-compose restart postgres

# Check database logs
docker-compose logs postgres
```

#### 3. **Jobs not executing**

**Error**: Jobs remain in SCHEDULED status

**Troubleshooting**:

```bash
# Check Quartz tables
SELECT * FROM qrtz_triggers WHERE trigger_state = 'BLOCKED';

# Check job execution logs
SELECT * FROM job_executions WHERE status = 'FAILED' ORDER BY start_time DESC LIMIT 10;

# Verify scheduler is running
curl http://localhost:8081/api/jobs/statistics -H "Authorization: Bearer <TOKEN>"
```

#### 4. **JWT token invalid or expired**

**Error**: `401 Unauthorized - Invalid or expired token`

**Solution**:

```bash
# Get new token by logging in again
curl -X POST http://localhost:8081/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "your_username",
    "password": "your_password"
  }'
```

#### 5. **Email jobs failing**

**Error**: `Email service not configured`

**Solution**: Configure SMTP in `application.yml`:

```yaml
spring:
  mail:
    host: smtp.gmail.com
    port: 587
    username: your-email@gmail.com
    password: your-app-password
    properties:
      mail:
        smtp:
          auth: true
          starttls:
            enable: true
            required: true
```

---

### Debugging Tips

**Enable Debug Logging**:

```yaml
logging:
  level:
    com.chronos: DEBUG
    org.quartz: DEBUG
    org.springframework.security: DEBUG
```

**Check Logs**:

```bash
# Backend logs
docker-compose logs -f backend

# Frontend logs (browser console)
# Press F12 → Console tab

# Database logs
docker-compose logs -f postgres
```

**Monitor Database**:

```bash
# Connect to database
docker-compose exec postgres psql -U chronos_user -d chronos

# Check jobs
SELECT id, name, status, next_execution_time FROM jobs;

# Check executions
SELECT * FROM job_executions ORDER BY start_time DESC LIMIT 20;
```

---

## 📞 Support & Documentation

### Additional Resources

- [API Testing Guide](backend/API_TESTING_GUIDE.md)
- [Architecture Documentation](backend/ARCHITECTURE.md)
- [Load Testing Guide](backend/LOAD_TESTING_GUIDE.md)
- [Deployment Guide](backend/DEPLOYMENT_GUIDE.md)
- [Scalability Analysis](backend/SCALABILITY_ANALYSIS.md)
- [Swagger UI](http://localhost:8081/swagger-ui.html)

### Getting Help

1. Check the troubleshooting section above
2. Review the documentation links above
3. Check application logs for error messages
4. Review database state for clues

---

## 📄 License

This project is provided as-is for educational and development purposes.

---

## 🎉 Summary

Chronos is a production-ready job scheduling system that combines:

- ✅ Robust job execution with retry logic
- ✅ User isolation and security
- ✅ Flexible job types and payloads
- ✅ Comprehensive API documentation
- ✅ Real-time monitoring and analytics
- ✅ Horizontal scalability with Quartz clustering
- ✅ Enterprise-grade reliability

**Get started now**:

```bash
cd /Users/techverito/Desktop/chronos
docker-compose up -d
# Access at http://localhost:3000
```

## 🎯 Job Types & Payloads

Chronos supports 7 different job types. Each type has a specific payload structure:

### Quick Payload Reference

**For quick access, here are the jobPayload JSON for each job type:**

#### 1. EMAIL

```json
{
  "recipient": "user@example.com",
  "subject": "Welcome to Chronos",
  "body": "This is your automated email from the Chronos scheduler."
}
```

#### 2. API_CALL

```json
{
  "apiUrl": "https://api.example.com/data",
  "method": "GET"
}
```

#### 3. SHELL_COMMAND

```json
{
  "command": "bash /opt/scripts/backup.sh",
  "workingDir": "/opt/scripts",
  "timeoutSeconds": 300
}
```

#### 4. DATA_PROCESSING

```json
{
  "dataSource": "customer_db",
  "operation": "TRANSFORM",
  "parameters": {
    "format": "CSV",
    "delimiter": ","
  }
}
```

#### 5. DATABASE_MAINTENANCE

```json
{
  "database": "production_db",
  "type": "BACKUP",
  "options": {
    "compression": "high",
    "destination": "/backups/prod_backup.sql"
  }
}
```

#### 6. LOG_CLEANUP

```json
{
  "logPath": "/var/log/app",
  "daysOld": 30,
  "pattern": "*.log"
}
```

#### 7. CUSTOM

```json
{
  "jobName": "generate_monthly_report",
  "parameters": {
    "month": 12,
    "year": 2024,
    "format": "PDF",
    "recipients": ["manager@company.com"]
  }
}
```

---

Happy scheduling! 🚀

---

## 🕐 Timezone Configuration (IST)

The Chronos Job Scheduling System is configured to use **Indian Standard Time (IST)** throughout the application.

### Overview

- **Timezone**: Indian Standard Time (IST)
- **UTC Offset**: UTC+5:30
- **Java ID**: `Asia/Kolkata`
- **No Daylight Saving**: IST is fixed year-round

### What This Means

- All scheduled times are interpreted as **IST**
- All date/time picker selections use **IST**
- All API responses show times in **IST**
- Database stores times in UTC but displays as IST
- All CRON expressions work with IST times

### Quick Examples

**Schedule a job for 9:00 AM IST daily:**

```json
{
  "name": "Daily Report",
  "frequency": "DAILY",
  "scheduledTime": "2024-12-20T09:00:00",
  "jobType": "EMAIL",
  "jobPayload": "{...}"
}
```

**Schedule with CRON for 6:00 AM IST every day:**

```json
{
  "name": "Morning Task",
  "frequency": "CUSTOM",
  "cronExpression": "0 6 * * *",
  "jobType": "DATABASE_MAINTENANCE",
  "jobPayload": "{...}"
}
```

### Frontend Behavior

- Date/time picker displays in browser's local time
- System automatically converts to IST for scheduling
- Preview shows the scheduled time in IST format
- Jobs list displays all times in IST

### Backend Implementation

**Key Components:**

1. **DateTimeUtil.java**: Central utility for IST operations

   ```java
   public static final ZoneId IST = ZoneId.of("Asia/Kolkata");
   public static LocalDateTime now() // Returns current IST time
   ```

2. **SchedulerService.java**: Converts local times to IST for Quartz
3. **JobExecutionService.java**: Tracks execution times in IST
4. **application.yml**: Jackson configuration for IST serialization

### Frequency Options in IST

| Frequency    | Behavior                               | Example                         |
| ------------ | -------------------------------------- | ------------------------------- |
| **ONE_TIME** | Runs at specified IST time             | 2024-12-20 10:00 AM IST         |
| **HOURLY**   | Every hour starting at :00 minutes IST | 00:00, 01:00, 02:00... IST      |
| **DAILY**    | Every day at midnight IST (00:00)      | Every 24 hours at 00:00 IST     |
| **WEEKLY**   | Every Sunday at midnight IST           | 2024-12-22 00:00 IST            |
| **MONTHLY**  | First of month at midnight IST         | 2024-01-01 00:00 IST            |
| **CUSTOM**   | CRON expression in IST                 | `0 9 * * *` = 9:00 AM IST daily |

### Database Timezone Handling

- **Storage**: All timestamps stored in UTC in PostgreSQL
- **Display**: Automatically converted to IST in API responses
- **Query**: Use `AT TIME ZONE 'Asia/Kolkata'` for manual conversions

```sql
-- Get job scheduled times in IST
SELECT name, scheduled_time AT TIME ZONE 'Asia/Kolkata' as ist_time
FROM jobs;
```

### Troubleshooting

**Issue**: Times showing incorrectly
**Solution**: Ensure `application.yml` has:

```yaml
spring:
  jackson:
    time-zone: Asia/Kolkata
```

**Issue**: Jobs not executing at IST time
**Solution**:

1. Verify server timezone: `timedatectl`
2. Check DateTimeUtil uses `Asia/Kolkata`
3. Review Quartz trigger times in database

### Complete IST Configuration Guide

For detailed information including:

- Backend code changes
- Frontend date/time picker details
- CRON expression examples
- Database migration queries
- Complete job creation examples

👉 See [TIMEZONE_CONFIGURATION.md](TIMEZONE_CONFIGURATION.md)

---

Happy scheduling in IST! 🚀
