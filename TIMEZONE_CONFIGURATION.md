# Indian Standard Time (IST) Configuration Guide

## Overview

The Chronos Job Scheduling System has been configured to use **Indian Standard Time (IST)** throughout the application. IST is UTC+5:30 and is represented as `Asia/Kolkata` in Java timezone identifiers.

All dates, times, and scheduling operations now use IST by default.

---

## Backend Changes

### 1. DateTimeUtil.java Updates

The `DateTimeUtil` utility class has been updated to use IST consistently:

```java
public static final ZoneId IST = ZoneId.of("Asia/Kolkata");

/**
 * Returns current time in Indian Standard Time (IST)
 * @return LocalDateTime in IST timezone
 */
public static LocalDateTime now() {
    return LocalDateTime.now(IST);
}

/**
 * Convert LocalDateTime to Date using IST timezone
 * @param localDateTime the local date time in IST
 * @return java.util.Date
 */
public static java.util.Date toDate(LocalDateTime localDateTime) {
    return java.util.Date.from(localDateTime.atZone(IST).toInstant());
}
```

### 2. SchedulerService.java Updates

The scheduler now converts times to IST when scheduling Quartz jobs:

```java
/**
 * Convert LocalDateTime to Date for Quartz using IST timezone
 */
private Date convertLocalDateTimeToDate(LocalDateTime localDateTime) {
    return Date.from(localDateTime.atZone(ZoneId.of("Asia/Kolkata")).toInstant());
}
```

### 3. JobExecutionService.java Updates

Job execution timestamps are now calculated using IST timezone:

```java
// Calculate execution time using IST timezone (Asia/Kolkata)
long executionTime = System.currentTimeMillis() - execution.getStartedAt()
        .atZone(java.time.ZoneId.of("Asia/Kolkata")).toInstant().toEpochMilli();
```

### 4. application.yml Configuration

The Spring Boot configuration now includes IST timezone settings:

```yaml
spring:
  # Timezone Configuration - Indian Standard Time (IST)
  jackson:
    time-zone: Asia/Kolkata
    serialization:
      write-dates-as-timestamps: false
      write-date-timestamps-as-nanoseconds: false
```

**What this does:**

- Sets Jackson JSON serialization to use IST
- Dates are serialized as formatted strings (not timestamps)
- Timestamps are in milliseconds (not nanoseconds)

---

## Frontend Changes

### JobFormModal.tsx - IST Time Display

The frontend already displays scheduled times in IST:

```typescript
// Format in IST (UTC+5:30)
const istDateTime = new Date(
  localDateTime.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }),
);
setExecutionTimeIST(format(istDateTime, "PPP p") + " IST");
```

**Features:**

- Date/time picker in browser uses local time
- Selected time is automatically adjusted to IST
- Display shows "IST" indicator for clarity

### Date/Time Input Fields

When creating or updating jobs:

1. Select date using the date picker
2. Select time using the time picker
3. The system automatically handles conversion to IST
4. Preview shows the scheduled time in IST format

---

## Frequency Options & IST

All frequency options now respect IST for scheduling:

### ONE_TIME

- Schedule runs at specified date/time in IST
- Example: `2024-12-20T10:00:00` IST

### HOURLY

- Repeats every hour (IST-based)
- First execution at next whole hour

### DAILY

- Runs once per day at midnight IST (00:00)
- Or at specified time if provided

### WEEKLY

- Runs every Sunday at midnight IST
- Or on specified day/time

### MONTHLY

- Runs on 1st of every month
- Or on specified date/time

### CUSTOM

- Uses CRON expression interpreted in IST
- Examples:
  - `0 0 * * *` → Every day at midnight IST
  - `0 8 * * *` → Every day at 8:00 AM IST
  - `0 */6 * * *` → Every 6 hours starting at midnight IST

---

## Database Timestamps

All timestamps stored in PostgreSQL are in UTC but are automatically converted to IST when:

- Displayed in the API responses
- Used for job scheduling
- Shown in the frontend UI

**Example:**

```sql
-- Database stores in UTC
INSERT INTO jobs (created_at, scheduled_time)
VALUES ('2024-12-20 04:30:00 UTC', '2024-12-20 04:30:00 UTC');

-- API returns in IST
{
  "createdAt": "2024-12-20T10:00:00",
  "scheduledTime": "2024-12-20T10:00:00"
}
-- The frontend interprets this as IST (UTC+5:30)
```

---

## API Request/Response Examples

### Create Job with IST Time

**Request:**

```bash
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Morning Email",
    "description": "Send email at 9:00 AM IST",
    "jobType": "EMAIL",
    "jobPayload": "{\"recipient\": \"user@example.com\", \"subject\": \"Morning Report\", \"body\": \"Good morning!\"}",
    "frequency": "DAILY",
    "scheduledTime": "2024-12-20T09:00:00",
    "maxRetries": 3,
    "retryDelaySeconds": 60
  }'
```

**Response (time is in IST):**

```json
{
  "success": true,
  "message": "Job created successfully",
  "data": {
    "id": 1,
    "name": "Morning Email",
    "scheduledTime": "2024-12-20T09:00:00",
    "nextExecutionTime": "2024-12-20T09:00:00",
    "createdAt": "2024-12-19T15:30:00",
    "updatedAt": "2024-12-19T15:30:00"
  }
}
```

---

## Cron Expressions in IST

When using `frequency: CUSTOM` with CRON expressions, times are interpreted in IST:

| CRON Expression | Meaning               | IST Time                       |
| --------------- | --------------------- | ------------------------------ |
| `0 0 * * *`     | Every day at midnight | 00:00 IST                      |
| `0 8 * * *`     | Every day at 8 AM     | 08:00 IST                      |
| `0 18 * * *`    | Every day at 6 PM     | 18:00 IST                      |
| `0 */6 * * *`   | Every 6 hours         | 00:00, 06:00, 12:00, 18:00 IST |
| `0 0 ? * MON`   | Every Monday midnight | Monday 00:00 IST               |
| `0 0 1 * *`     | First of every month  | 00:00 IST on 1st               |

---

## Example: Creating Jobs in IST

### Example 1: Send Daily Report at 9:00 AM IST

**Request:**

```bash
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Daily Report",
    "jobType": "EMAIL",
    "jobPayload": "{\"recipient\": \"team@company.com\", \"subject\": \"Daily Report\", \"body\": \"Here is the daily report\"}",
    "frequency": "DAILY",
    "scheduledTime": "2024-12-20T09:00:00",
    "maxRetries": 3
  }'
```

The job will execute every day at **9:00 AM IST (3:30 AM UTC)**.

### Example 2: Hourly Database Backup at IST

**Request:**

```bash
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Hourly Backup",
    "jobType": "DATABASE_MAINTENANCE",
    "jobPayload": "{\"database\": \"prod_db\", \"type\": \"BACKUP\"}",
    "frequency": "CUSTOM",
    "cronExpression": "0 * * * *",
    "maxRetries": 1
  }'
```

The job will execute every hour at **:00 minutes IST** (e.g., 00:00, 01:00, 02:00, ... IST).

### Example 3: Weekly Maintenance on Sunday at 2:00 AM IST

**Request:**

```bash
curl -X POST http://localhost:8081/api/jobs \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Weekly Maintenance",
    "jobType": "DATABASE_MAINTENANCE",
    "jobPayload": "{\"database\": \"prod_db\", \"type\": \"VACUUM\"}",
    "frequency": "CUSTOM",
    "cronExpression": "0 2 ? * SUN",
    "maxRetries": 2
  }'
```

The job will execute every **Sunday at 2:00 AM IST**.

---

## Frontend Date/Time Selection

### How Date/Time Picker Works

1. **User selects date & time** in their browser's date/time picker
2. **Browser interprets as local time** (user's machine time)
3. **System converts to IST** for storage and scheduling
4. **Preview displays** the time in IST format

### Example Flow:

```
User Input:     2024-12-20 14:30 (User's Local Time)
                     ↓
Conversion:     Convert to IST (2024-12-20 10:00 or 2024-12-20 09:00, depending on user's timezone)
                     ↓
Storage:        Stored in database as UTC, displayed as IST
                     ↓
Display:        "Dec 20, 2024 10:00 AM IST"
```

---

## Troubleshooting

### Issue: Times showing incorrectly in API responses

**Solution**: Ensure `application.yml` has correct Jackson configuration:

```yaml
spring:
  jackson:
    time-zone: Asia/Kolkata
```

### Issue: Jobs not executing at correct IST time

**Solution**: Verify:

1. Server timezone is set to IST: `timedatectl set-timezone Asia/Kolkata`
2. Database is set to IST or UTC (with conversion)
3. Quartz scheduler is using correct timezone

### Issue: Frontend showing wrong time

**Solution**:

1. Check browser timezone settings
2. Clear browser cache
3. Verify `DateTimeUtil.IST` constant is set to `"Asia/Kolkata"`

---

## Java TimeZone IDs Reference

**Indian Standard Time**:

- **Primary ID**: `Asia/Kolkata`
- **Alternate ID**: `Asia/Calcutta` (deprecated but supported)
- **UTC Offset**: +5:30 (no DST)
- **Region**: India

---

## Database Queries with IST

### Check job scheduled times in IST

```sql
-- PostgreSQL: Convert UTC to IST (UTC+5:30)
SELECT
    id,
    name,
    scheduled_time AT TIME ZONE 'Asia/Kolkata' as scheduled_time_ist,
    next_execution_time AT TIME ZONE 'Asia/Kolkata' as next_execution_ist
FROM jobs
ORDER BY next_execution_time;
```

### Get jobs scheduled for today (IST)

```sql
-- Get all jobs scheduled for today in IST
SELECT
    id,
    name,
    scheduled_time AT TIME ZONE 'Asia/Kolkata' as scheduled_time_ist
FROM jobs
WHERE (scheduled_time AT TIME ZONE 'Asia/Kolkata')::DATE = CURRENT_DATE;
```

---

## Migration from Other Timezones

If migrating from a different timezone:

1. **Update DateTimeUtil.java**:
   - Change `ZoneId.of("Asia/Kolkata")` to new timezone

2. **Update application.yml**:
   - Change `time-zone: Asia/Kolkata` to new timezone

3. **Update frontend** (if needed):
   - Change `timeZone: 'Asia/Kolkata'` to new timezone

4. **Data migration** (optional):
   - Quartz tables store in UTC, so no migration needed
   - Custom tables: convert using database functions

---

## Summary

✅ **Backend**: All Java code uses `ZoneId.of("Asia/Kolkata")`
✅ **Database**: Timestamps stored in UTC, converted to IST on retrieval
✅ **API**: All responses show times in IST
✅ **Frontend**: Date/time picker and display use IST
✅ **Scheduling**: CRON expressions and frequency options use IST

All times in the system now follow **Indian Standard Time (IST)** consistently! 🕐
