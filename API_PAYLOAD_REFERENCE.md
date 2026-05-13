# API Payload Reference Guide

Quick reference for all job type payloads and API request examples.

---

## Table of Contents

1. [Authentication Payloads](#authentication-payloads)
2. [Job Creation Payloads](#job-creation-payloads)
3. [Job Type Payloads](#job-type-payloads)
4. [Complete cURL Examples](#complete-curl-examples)

---

## Authentication Payloads

### Register New User

**Endpoint**: `POST /auth/register`

```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "SecurePassword123!"
}
```

**Response**:

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "token": "eyJhbGciOiJIUzUxMiJ9...",
    "userId": 1,
    "username": "john_doe",
    "email": "john@example.com"
  }
}
```

---

### Login User

**Endpoint**: `POST /auth/login`

```json
{
  "username": "john_doe",
  "password": "SecurePassword123!"
}
```

**Response**:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzUxMiJ9...",
    "userId": 1,
    "username": "john_doe",
    "email": "john@example.com"
  }
}
```

---

## Job Creation Payloads

### Base Job Creation Structure

**Endpoint**: `POST /jobs`

```json
{
  "name": "Job Name",
  "description": "Job Description",
  "jobType": "JOB_TYPE",
  "jobPayload": "{ JSON payload for the specific job type }",
  "frequency": "ONE_TIME|HOURLY|DAILY|WEEKLY|MONTHLY|CUSTOM",
  "scheduledTime": "2024-12-20T10:00:00",
  "cronExpression": "0 0 * * *",
  "maxRetries": 3,
  "retryDelaySeconds": 60
}
```

---

## Job Type Payloads

### 1. EMAIL

Send emails via SMTP.

**Required Fields**:

- `recipient` - Email address
- `subject` - Email subject
- `body` - Email body (plain text)

**Payload**:

```json
{
  "recipient": "user@example.com",
  "subject": "Welcome to Chronos",
  "body": "This is your automated email from the Chronos scheduler."
}
```

**Full Job Creation**:

```json
{
  "name": "Send Welcome Email",
  "description": "Send welcome email to new user",
  "jobType": "EMAIL",
  "jobPayload": "{\"recipient\": \"user@example.com\", \"subject\": \"Welcome!\", \"body\": \"Welcome to Chronos\"}",
  "frequency": "ONE_TIME",
  "scheduledTime": "2024-12-20T10:00:00",
  "maxRetries": 3,
  "retryDelaySeconds": 60
}
```

---

### 2. API_CALL

Make HTTP requests to external APIs.

**Required Fields**:

- `apiUrl` - Target API URL

**Optional Fields**:

- `method` - HTTP method (GET, POST, PUT, DELETE) - default: GET
- `body` - Request body for POST/PUT
- `contentType` - Content-Type header - default: application/json

**Example 1: GET Request**:

```json
{
  "apiUrl": "https://api.example.com/data",
  "method": "GET"
}
```

**Example 2: POST Request**:

```json
{
  "apiUrl": "https://api.example.com/webhook",
  "method": "POST",
  "body": "{\"event\": \"report_generated\", \"timestamp\": \"2024-12-19T15:30:00\"}",
  "contentType": "application/json"
}
```

**Example 3: PUT Request**:

```json
{
  "apiUrl": "https://api.example.com/resource/123",
  "method": "PUT",
  "body": "{\"status\": \"updated\", \"updatedAt\": \"2024-12-19T16:00:00\"}",
  "contentType": "application/json"
}
```

**Full Job Creation**:

```json
{
  "name": "Call Analytics API",
  "description": "Fetch analytics data from external API",
  "jobType": "API_CALL",
  "jobPayload": "{\"apiUrl\": \"https://api.example.com/analytics\", \"method\": \"GET\"}",
  "frequency": "HOURLY",
  "maxRetries": 2,
  "retryDelaySeconds": 120
}
```

---

### 3. SHELL_COMMAND

Execute system commands and scripts.

**Required Fields**:

- `command` - Command with arguments (space-separated, no shell)

**Optional Fields**:

- `workingDir` - Working directory for execution
- `timeoutSeconds` - Maximum execution time (default: 30)

**Example 1: List Files**:

```json
{
  "command": "ls -la",
  "workingDir": "/home/user/data",
  "timeoutSeconds": 5
}
```

**Example 2: Run Script**:

```json
{
  "command": "bash /opt/scripts/backup.sh",
  "workingDir": "/opt/scripts",
  "timeoutSeconds": 300
}
```

**Example 3: Execute Python Script**:

```json
{
  "command": "python /opt/scripts/process.py --input data.csv --output result.json",
  "workingDir": "/opt/scripts",
  "timeoutSeconds": 600
}
```

**Full Job Creation**:

```json
{
  "name": "Backup Database",
  "description": "Run database backup script",
  "jobType": "SHELL_COMMAND",
  "jobPayload": "{\"command\": \"bash /opt/scripts/backup.sh\", \"workingDir\": \"/opt/scripts\", \"timeoutSeconds\": 300}",
  "frequency": "DAILY",
  "scheduledTime": "2024-12-20T02:00:00",
  "maxRetries": 1,
  "retryDelaySeconds": 600
}
```

---

### 4. DATA_PROCESSING

Execute data processing or ETL operations.

**Required Fields**:

- `dataSource` - Data source identifier or path
- `operation` - Operation type (TRANSFORM, VALIDATE, AGGREGATE, etc.)

**Optional Fields**:

- `parameters` - Additional operation parameters

**Example 1: Data Transformation**:

```json
{
  "dataSource": "customer_db",
  "operation": "TRANSFORM",
  "parameters": {
    "format": "CSV",
    "delimiter": ",",
    "encoding": "UTF-8",
    "compression": "gzip"
  }
}
```

**Example 2: Data Validation**:

```json
{
  "dataSource": "daily_transactions",
  "operation": "VALIDATE",
  "parameters": {
    "rules": ["no_null_amounts", "valid_dates", "unique_ids"],
    "stopOnError": false
  }
}
```

**Example 3: Data Aggregation**:

```json
{
  "dataSource": "sales_data",
  "operation": "AGGREGATE",
  "parameters": {
    "groupBy": ["region", "product"],
    "metrics": ["sum_amount", "count_transactions", "avg_value"]
  }
}
```

**Full Job Creation**:

```json
{
  "name": "Process Daily Data",
  "description": "Transform and validate daily transaction data",
  "jobType": "DATA_PROCESSING",
  "jobPayload": "{\"dataSource\": \"daily_transactions\", \"operation\": \"TRANSFORM\", \"parameters\": {\"format\": \"CSV\", \"delimiter\": \",\"}}",
  "frequency": "DAILY",
  "scheduledTime": "2024-12-20T01:00:00",
  "maxRetries": 2,
  "retryDelaySeconds": 300
}
```

---

### 5. DATABASE_MAINTENANCE

Execute database maintenance tasks.

**Required Fields**:

- `database` - Database name or connection identifier
- `type` - Maintenance type (BACKUP, VACUUM, ANALYZE, REINDEX, CLEANUP)

**Optional Fields**:

- `options` - Type-specific options

**Example 1: Database Backup**:

```json
{
  "database": "production_db",
  "type": "BACKUP",
  "options": {
    "format": "custom",
    "compression": "high",
    "destination": "/backups/prod_db_backup.sql",
    "includeData": true
  }
}
```

**Example 2: Vacuum & Analyze**:

```json
{
  "database": "production_db",
  "type": "VACUUM",
  "options": {
    "analyze": true,
    "full": false,
    "verbose": true
  }
}
```

**Example 3: Reindex**:

```json
{
  "database": "production_db",
  "type": "REINDEX",
  "options": {
    "indexName": "idx_user_id",
    "concurrent": true
  }
}
```

**Example 4: Cleanup**:

```json
{
  "database": "production_db",
  "type": "CLEANUP",
  "options": {
    "retentionDays": 90,
    "deleteOrphanRecords": true
  }
}
```

**Full Job Creation**:

```json
{
  "name": "Database Maintenance",
  "description": "Backup and optimize production database",
  "jobType": "DATABASE_MAINTENANCE",
  "jobPayload": "{\"database\": \"production_db\", \"type\": \"BACKUP\", \"options\": {\"compression\": \"high\", \"destination\": \"/backups/prod_backup.sql\"}}",
  "frequency": "DAILY",
  "scheduledTime": "2024-12-20T03:00:00",
  "maxRetries": 1,
  "retryDelaySeconds": 300
}
```

---

### 6. LOG_CLEANUP

Clean up old log files.

**Required Fields**:

- `logPath` - Directory path containing logs

**Optional Fields**:

- `daysOld` - Delete logs older than this many days (default: 7)
- `pattern` - File name pattern to match (e.g., "\*.log")
- `recursive` - Search subdirectories (default: true)

**Example 1: Clean Application Logs**:

```json
{
  "logPath": "/var/log/app",
  "daysOld": 30,
  "pattern": "*.log",
  "recursive": true
}
```

**Example 2: Clean Backup Logs**:

```json
{
  "logPath": "/var/log/backups",
  "daysOld": 90,
  "pattern": "backup_*.log"
}
```

**Example 3: Clean Specific Log Type**:

```json
{
  "logPath": "/var/log/error",
  "daysOld": 14,
  "pattern": "error_*.log",
  "recursive": false
}
```

**Full Job Creation**:

```json
{
  "name": "Clean Old Logs",
  "description": "Remove log files older than 30 days",
  "jobType": "LOG_CLEANUP",
  "jobPayload": "{\"logPath\": \"/var/log/app\", \"daysOld\": 30, \"pattern\": \"*.log\"}",
  "frequency": "WEEKLY",
  "scheduledTime": "2024-12-22T04:00:00",
  "maxRetries": 1,
  "retryDelaySeconds": 300
}
```

---

### 7. CUSTOM

Execute custom business logic.

**Required Fields**:

- `jobName` - Custom job identifier

**Optional Fields**:

- `parameters` - Custom parameters (any JSON structure)

**Example 1: Notification Job**:

```json
{
  "jobName": "send_notifications",
  "parameters": {
    "type": "SMS",
    "recipients": ["user1", "user2", "user3"],
    "message": "Your account has been updated",
    "priority": "HIGH"
  }
}
```

**Example 2: Report Generation**:

```json
{
  "jobName": "generate_monthly_report",
  "parameters": {
    "month": 12,
    "year": 2024,
    "format": "PDF",
    "recipients": ["manager@company.com"],
    "includeCharts": true,
    "timezone": "UTC"
  }
}
```

**Example 3: Data Sync**:

```json
{
  "jobName": "sync_external_data",
  "parameters": {
    "source": "third_party_api",
    "target": "local_database",
    "dataTypes": ["users", "orders", "products"],
    "fullSync": false,
    "timeout": 3600
  }
}
```

**Full Job Creation**:

```json
{
  "name": "Generate Monthly Report",
  "description": "Generate and send monthly business report",
  "jobType": "CUSTOM",
  "jobPayload": "{\"jobName\": \"generate_monthly_report\", \"parameters\": {\"month\": 12, \"format\": \"PDF\", \"recipients\": [\"manager@company.com\"]}}",
  "frequency": "MONTHLY",
  "scheduledTime": "2024-12-30T09:00:00",
  "maxRetries": 2,
  "retryDelaySeconds": 600
}
```

---

## Complete cURL Examples

### 1. Register and Get Token

```bash
#!/bin/bash

# Register new user
REGISTER_RESPONSE=$(curl -s -X POST http://localhost:8081/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "demo_user",
    "email": "demo@example.com",
    "password": "DemoPassword123!"
  }')

echo "Registration Response:"
echo $REGISTER_RESPONSE | jq .

# Extract token
TOKEN=$(echo $REGISTER_RESPONSE | jq -r '.data.token')
echo "Token: $TOKEN"
```

---

### 2. Create Email Job

```bash
#!/bin/bash

TOKEN="your_jwt_token_here"
BASE_URL="http://localhost:8081/api"

curl -X POST $BASE_URL/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Daily Email Report",
    "description": "Send daily report to team",
    "jobType": "EMAIL",
    "jobPayload": "{\"recipient\": \"team@example.com\", \"subject\": \"Daily Report\", \"body\": \"Here is your daily report\"}",
    "frequency": "DAILY",
    "scheduledTime": "2024-12-20T08:00:00",
    "maxRetries": 3,
    "retryDelaySeconds": 60
  }' | jq .
```

---

### 3. Create API Call Job

```bash
#!/bin/bash

TOKEN="your_jwt_token_here"
BASE_URL="http://localhost:8081/api"

curl -X POST $BASE_URL/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sync Data with External API",
    "description": "Sync customer data with third-party service",
    "jobType": "API_CALL",
    "jobPayload": "{\"apiUrl\": \"https://api.example.com/sync\", \"method\": \"POST\", \"body\": \"{\\\"syncType\\\": \\\"incremental\\\"}\"}",
    "frequency": "HOURLY",
    "maxRetries": 2,
    "retryDelaySeconds": 120
  }' | jq .
```

---

### 4. Create Shell Command Job

```bash
#!/bin/bash

TOKEN="your_jwt_token_here"
BASE_URL="http://localhost:8081/api"

curl -X POST $BASE_URL/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Backup Database",
    "description": "Backup PostgreSQL database",
    "jobType": "SHELL_COMMAND",
    "jobPayload": "{\"command\": \"pg_dump production_db > /backups/prod_backup.sql\", \"workingDir\": \"/backups\", \"timeoutSeconds\": 600}",
    "frequency": "DAILY",
    "scheduledTime": "2024-12-20T02:00:00",
    "maxRetries": 1,
    "retryDelaySeconds": 600
  }' | jq .
```

---

### 5. Create Database Maintenance Job

```bash
#!/bin/bash

TOKEN="your_jwt_token_here"
BASE_URL="http://localhost:8081/api"

curl -X POST $BASE_URL/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Database Optimization",
    "description": "Vacuum and analyze database",
    "jobType": "DATABASE_MAINTENANCE",
    "jobPayload": "{\"database\": \"production_db\", \"type\": \"VACUUM\", \"options\": {\"analyze\": true, \"full\": false}}",
    "frequency": "WEEKLY",
    "scheduledTime": "2024-12-23T03:00:00",
    "maxRetries": 1,
    "retryDelaySeconds": 300
  }' | jq .
```

---

### 6. Create Data Processing Job

```bash
#!/bin/bash

TOKEN="your_jwt_token_here"
BASE_URL="http://localhost:8081/api"

curl -X POST $BASE_URL/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Process Customer Data",
    "description": "Validate and transform customer data",
    "jobType": "DATA_PROCESSING",
    "jobPayload": "{\"dataSource\": \"customer_db\", \"operation\": \"TRANSFORM\", \"parameters\": {\"format\": \"CSV\", \"delimiter\": \",\", \"encoding\": \"UTF-8\"}}",
    "frequency": "DAILY",
    "scheduledTime": "2024-12-20T01:00:00",
    "maxRetries": 2,
    "retryDelaySeconds": 300
  }' | jq .
```

---

### 7. Create Log Cleanup Job

```bash
#!/bin/bash

TOKEN="your_jwt_token_here"
BASE_URL="http://localhost:8081/api"

curl -X POST $BASE_URL/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Clean Old Logs",
    "description": "Remove logs older than 30 days",
    "jobType": "LOG_CLEANUP",
    "jobPayload": "{\"logPath\": \"/var/log/app\", \"daysOld\": 30, \"pattern\": \"*.log\"}",
    "frequency": "WEEKLY",
    "scheduledTime": "2024-12-22T04:00:00",
    "maxRetries": 1,
    "retryDelaySeconds": 300
  }' | jq .
```

---

### 8. Create Custom Job

```bash
#!/bin/bash

TOKEN="your_jwt_token_here"
BASE_URL="http://localhost:8081/api"

curl -X POST $BASE_URL/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Generate Monthly Report",
    "description": "Generate and send monthly report",
    "jobType": "CUSTOM",
    "jobPayload": "{\"jobName\": \"generate_report\", \"parameters\": {\"month\": 12, \"year\": 2024, \"format\": \"PDF\"}}",
    "frequency": "MONTHLY",
    "scheduledTime": "2024-12-30T09:00:00",
    "maxRetries": 2,
    "retryDelaySeconds": 600
  }' | jq .
```

---

### 9. Get All Jobs

```bash
#!/bin/bash

TOKEN="your_jwt_token_here"
BASE_URL="http://localhost:8081/api"

curl -X GET "$BASE_URL/jobs?page=0&size=10" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" | jq .
```

---

### 10. Get Job Execution History

```bash
#!/bin/bash

TOKEN="your_jwt_token_here"
BASE_URL="http://localhost:8081/api"
JOB_ID=1

curl -X GET "$BASE_URL/jobs/$JOB_ID/executions?page=0&size=20" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" | jq .
```

---

### 11. Get Latest Job Execution

```bash
#!/bin/bash

TOKEN="your_jwt_token_here"
BASE_URL="http://localhost:8081/api"
JOB_ID=1

curl -X GET "$BASE_URL/jobs/$JOB_ID/executions/latest" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" | jq .
```

---

### 12. Cancel a Job

```bash
#!/bin/bash

TOKEN="your_jwt_token_here"
BASE_URL="http://localhost:8081/api"
JOB_ID=1

curl -X POST "$BASE_URL/jobs/$JOB_ID/cancel" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" | jq .
```

---

### 13. Update a Job

```bash
#!/bin/bash

TOKEN="your_jwt_token_here"
BASE_URL="http://localhost:8081/api"
JOB_ID=1

curl -X PUT "$BASE_URL/jobs/$JOB_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Updated Job Name",
    "description": "Updated description",
    "frequency": "DAILY",
    "scheduledTime": "2024-12-20T09:00:00",
    "maxRetries": 5
  }' | jq .
```

---

## Frequency Options

Use these values for the `frequency` field in job creation:

- `ONE_TIME` - Execute once at specified time
- `HOURLY` - Execute every hour
- `DAILY` - Execute once per day
- `WEEKLY` - Execute once per week
- `MONTHLY` - Execute once per month
- `CUSTOM` - Use CRON expression (provide `cronExpression` field)

---

## CRON Expression Examples

Use these for `frequency: CUSTOM` with `cronExpression`:

| Pattern        | Meaning                              |
| -------------- | ------------------------------------ |
| `0 0 * * *`    | Every day at midnight                |
| `0 8 * * *`    | Every day at 8:00 AM                 |
| `0 */6 * * *`  | Every 6 hours                        |
| `0 0 * * 0`    | Every Sunday at midnight             |
| `0 0 1 * *`    | First day of every month at midnight |
| `*/15 * * * *` | Every 15 minutes                     |
| `0 2 * * 1-5`  | Every weekday at 2:00 AM             |

---

## Error Codes

| Code | Meaning                              |
| ---- | ------------------------------------ |
| 200  | Success                              |
| 201  | Created                              |
| 400  | Bad Request (invalid payload)        |
| 401  | Unauthorized (missing/invalid token) |
| 403  | Forbidden (user doesn't own job)     |
| 404  | Not Found (job doesn't exist)        |
| 500  | Server Error                         |

---

## Tips & Tricks

1. **Always escape JSON in jobPayload**: Use `\"` for nested quotes
2. **Use jq for parsing**: `| jq .` for pretty-printed JSON
3. **Save tokens in variables**: `TOKEN=$(curl ... | jq -r '.data.token')`
4. **Test payloads**: Create ONE_TIME jobs to test without affecting schedules
5. **Check executions**: Use `/executions/latest` to debug failed jobs
6. **Dry run**: Create jobs with PENDING status to review before scheduling

---

**For more information, see the main [README.md](README.md)**
