# API Testing Guide

## Using Postman or cURL

### 1. User Registration

**Request:**
```bash
curl -X POST http://localhost:8081/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "TestPassword123"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "token": "eyJhbGciOiJIUzUxMiJ9...",
    "username": "testuser",
    "email": "test@example.com",
    "userId": 1
  }
}
```

---

### 2. User Login

**Request:**
```bash
curl -X POST http://localhost:8081/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "TestPassword123"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzUxMiJ9...",
    "username": "testuser",
    "email": "test@example.com",
    "userId": 1
  }
}
```

---

### 3. Create One-Time Job

**Request:**
```bash
TOKEN="your_jwt_token_here"

curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Send Welcome Email",
    "description": "Send welcome email to new user",
    "jobType": "EMAIL",
    "jobPayload": "{\"recipient\": \"user@example.com\", \"subject\": \"Welcome!\", \"body\": \"Welcome to Chronos\"}",
    "frequency": "ONE_TIME",
    "scheduledTime": "2024-04-20T15:30:00",
    "maxRetries": 3,
    "retryDelaySeconds": 60
  }'
```

---

### 4. Create Daily Recurring Job

**Request:**
```bash
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Daily Database Backup",
    "description": "Backup production database daily",
    "jobType": "DATABASE_MAINTENANCE",
    "jobPayload": "{\"database\": \"production_db\", \"type\": \"BACKUP\"}",
    "frequency": "DAILY",
    "scheduledTime": "2024-04-20T02:00:00",
    "maxRetries": 2,
    "retryDelaySeconds": 300
  }'
```

---

### 5. Create Custom Cron Job

**Request:**
```bash
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Weekly Report Generation",
    "description": "Generate weekly analytics report every Monday at 8 AM",
    "jobType": "DATA_PROCESSING",
    "jobPayload": "{\"dataSource\": \"analytics_db\", \"operation\": \"GENERATE_REPORT\"}",
    "frequency": "CUSTOM",
    "cronExpression": "0 8 * * MON",
    "maxRetries": 1,
    "retryDelaySeconds": 600
  }'
```

---

### 6. Get All Jobs

**Request:**
```bash
curl -X GET "http://localhost:8081/api/jobs?page=0&size=10" \
  -H "Authorization: Bearer $TOKEN"
```

**Response:**
```json
{
  "success": true,
  "message": "Jobs retrieved successfully",
  "data": {
    "content": [
      {
        "id": 1,
        "name": "Send Welcome Email",
        "description": "Send welcome email to new user",
        "jobType": "EMAIL",
        "status": "SCHEDULED",
        "frequency": "ONE_TIME",
        "nextExecutionTime": "2024-04-20T15:30:00",
        "totalExecutions": 0,
        "successfulExecutions": 0,
        "failedExecutions": 0,
        "createdAt": "2024-04-19T10:00:00"
      }
    ],
    "totalElements": 1,
    "totalPages": 1
  }
}
```

---

### 7. Get Job Details

**Request:**
```bash
curl -X GET http://localhost:8081/api/jobs/1 \
  -H "Authorization: Bearer $TOKEN"
```

---

### 8. Update Job

**Request:**
```bash
curl -X PUT http://localhost:8081/api/jobs/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Updated Job Name",
    "description": "Updated description",
    "jobType": "EMAIL",
    "jobPayload": "{\"recipient\": \"updated@example.com\", \"subject\": \"Updated\", \"body\": \"Updated body\"}",
    "frequency": "ONE_TIME",
    "scheduledTime": "2024-04-21T15:30:00",
    "maxRetries": 5,
    "retryDelaySeconds": 120
  }'
```

---

### 9. Pause Job

**Request:**
```bash
curl -X POST http://localhost:8081/api/jobs/1/pause \
  -H "Authorization: Bearer $TOKEN"
```

---

### 10. Resume Job

**Request:**
```bash
curl -X POST http://localhost:8081/api/jobs/1/resume \
  -H "Authorization: Bearer $TOKEN"
```

---

### 11. Cancel Job

**Request:**
```bash
curl -X POST http://localhost:8081/api/jobs/1/cancel \
  -H "Authorization: Bearer $TOKEN"
```

---

### 12. Get Jobs by Status

**Request:**
```bash
curl -X GET "http://localhost:8081/api/jobs/status/SCHEDULED?page=0&size=10" \
  -H "Authorization: Bearer $TOKEN"
```

---

### 13. Get Job Statistics

**Request:**
```bash
curl -X GET http://localhost:8081/api/jobs/statistics \
  -H "Authorization: Bearer $TOKEN"
```

**Response:**
```json
{
  "success": true,
  "message": "Statistics retrieved successfully",
  "data": {
    "totalJobs": 5,
    "scheduledJobs": 3,
    "runningJobs": 0,
    "completedJobs": 1,
    "failedJobs": 1
  }
}
```

---

### 14. Get Execution History

**Request:**
```bash
curl -X GET "http://localhost:8081/api/jobs/1/executions?page=0&size=20" \
  -H "Authorization: Bearer $TOKEN"
```

**Response:**
```json
{
  "success": true,
  "message": "Execution history retrieved successfully",
  "data": {
    "content": [
      {
        "id": 1,
        "jobId": 1,
        "status": "SUCCESS",
        "startedAt": "2024-04-20T15:30:00",
        "completedAt": "2024-04-20T15:30:05",
        "executionTimeMs": 5000,
        "output": "Email sent successfully to user@example.com",
        "errorMessage": null,
        "retryAttempt": 0,
        "isRetried": false
      }
    ],
    "totalElements": 1,
    "totalPages": 1
  }
}
```

---

### 15. Get Latest Execution

**Request:**
```bash
curl -X GET http://localhost:8081/api/jobs/1/executions/latest \
  -H "Authorization: Bearer $TOKEN"
```

---

### 16. Get Executions by Status

**Request:**
```bash
curl -X GET "http://localhost:8081/api/jobs/1/executions/status/SUCCESS?page=0&size=10" \
  -H "Authorization: Bearer $TOKEN"
```

---

### 17. Delete Job

**Request:**
```bash
curl -X DELETE http://localhost:8081/api/jobs/1 \
  -H "Authorization: Bearer $TOKEN"
```

---

## Example Payloads for Different Job Types

### EMAIL Job
```json
{
  "jobType": "EMAIL",
  "jobPayload": {
    "recipient": "user@example.com",
    "subject": "Test Email",
    "body": "This is a test email"
  }
}
```

### DATA_PROCESSING Job
```json
{
  "jobType": "DATA_PROCESSING",
  "jobPayload": {
    "dataSource": "mysql://db.example.com:3306/data",
    "operation": "IMPORT_DATA"
  }
}
```

### DATABASE_MAINTENANCE Job
```json
{
  "jobType": "DATABASE_MAINTENANCE",
  "jobPayload": {
    "database": "postgres://db.example.com/production",
    "type": "VACUUM"
  }
}
```

### API_CALL Job
```json
{
  "jobType": "API_CALL",
  "jobPayload": {
    "apiUrl": "https://api.example.com/webhook",
    "method": "POST"
  }
}
```

### LOG_CLEANUP Job
```json
{
  "jobType": "LOG_CLEANUP",
  "jobPayload": {
    "logPath": "/var/log/application",
    "daysOld": 30
  }
}
```

### CUSTOM Job
```json
{
  "jobType": "CUSTOM",
  "jobPayload": {
    "jobName": "CustomProcessing",
    "parameters": {
      "key1": "value1",
      "key2": "value2"
    }
  }
}
```

---

## Common Cron Expressions

- `0 0 * * *` - Daily at midnight
- `0 9 * * MON-FRI` - Weekdays at 9 AM
- `0 */6 * * *` - Every 6 hours
- `0 0 1 * *` - First day of every month
- `0 0 * * 0` - Every Sunday at midnight
- `*/15 * * * *` - Every 15 minutes
- `0 2 * * *` - Every day at 2 AM
- `0 0 * * 1-5` - Weekdays at midnight

---

## Error Response Examples

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Invalid or expired token",
  "error": "UNAUTHORIZED",
  "timestamp": 1650381600000
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Job not found",
  "error": "JOB_NOT_FOUND",
  "timestamp": 1650381600000
}
```

### 400 Bad Request
```json
{
  "success": false,
  "message": "Invalid input provided",
  "error": "INVALID_INPUT",
  "timestamp": 1650381600000
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "An unexpected error occurred",
  "error": "INTERNAL_SERVER_ERROR",
  "timestamp": 1650381600000
}
```

