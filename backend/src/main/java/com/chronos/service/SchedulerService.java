package com.chronos.service;

import com.chronos.domain.entity.Job;
import com.chronos.scheduler.JobExecutionQuartzJob;
import lombok.extern.slf4j.Slf4j;
import org.quartz.*;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;

/**
 * Scheduler Service for managing Quartz job scheduling
 */
@Slf4j
@Service
public class SchedulerService {

    private final Scheduler scheduler;

    public SchedulerService(Scheduler scheduler) {
        this.scheduler = scheduler;
    }

    /**
     * Schedule a new job
     */
    public void scheduleJob(Job job) {
        try {
            String jobKey = "job_" + job.getId();
            String triggerKey = "trigger_" + job.getId();

            JobDetail jobDetail = JobBuilder.newJob(JobExecutionQuartzJob.class)
                    .withIdentity(jobKey, "chronos")
                    .usingJobData("jobId", job.getId())
                    .build();

            Trigger trigger = createTrigger(job, triggerKey);

            if (!scheduler.checkExists(new JobKey(jobKey, "chronos"))) {
                scheduler.scheduleJob(jobDetail, trigger);
                log.info("Job scheduled: {} with trigger: {}", jobKey, triggerKey);
            }
        } catch (SchedulerException e) {
            log.error("Failed to schedule job: {}", job.getId(), e);
        }
    }

    /**
     * Reschedule an existing job
     */
    public void rescheduleJob(Job job) {
        try {
            String jobKey = "job_" + job.getId();
            String triggerKey = "trigger_" + job.getId();

            // Delete existing trigger
            if (scheduler.checkExists(new TriggerKey(triggerKey, "chronos"))) {
                scheduler.unscheduleJob(new TriggerKey(triggerKey, "chronos"));
            }

            // Create new trigger
            Trigger newTrigger = createTrigger(job, triggerKey);

            scheduler.rescheduleJob(new TriggerKey(triggerKey, "chronos"), newTrigger);
            log.info("Job rescheduled: {}", jobKey);
        } catch (SchedulerException e) {
            log.error("Failed to reschedule job: {}", job.getId(), e);
        }
    }

    /**
     * Delete a scheduled job
     */
    public void deleteJob(Job job) {
        try {
            String jobKey = "job_" + job.getId();
            scheduler.deleteJob(new JobKey(jobKey, "chronos"));
            log.info("Job deleted from scheduler: {}", jobKey);
        } catch (SchedulerException e) {
            log.error("Failed to delete job: {}", job.getId(), e);
        }
    }

    /**
     * Pause a job
     */
    public void pauseJob(Job job) {
        try {
            String jobKey = "job_" + job.getId();
            scheduler.pauseJob(new JobKey(jobKey, "chronos"));
            log.info("Job paused: {}", jobKey);
        } catch (SchedulerException e) {
            log.error("Failed to pause job: {}", job.getId(), e);
        }
    }

    /**
     * Resume a paused job
     */
    public void resumeJob(Job job) {
        try {
            String jobKey = "job_" + job.getId();
            scheduler.resumeJob(new JobKey(jobKey, "chronos"));
            log.info("Job resumed: {}", jobKey);
        } catch (SchedulerException e) {
            log.error("Failed to resume job: {}", job.getId(), e);
        }
    }

    /**
     * Create a Quartz trigger based on job frequency
     */
    private Trigger createTrigger(Job job, String triggerKey) {
        TriggerBuilder<Trigger> triggerBuilder = TriggerBuilder.newTrigger()
                .withIdentity(triggerKey, "chronos");

        if (job.getNextExecutionTime() != null) {
            Date startTime = convertLocalDateTimeToDate(job.getNextExecutionTime());
            triggerBuilder.startAt(startTime);
        }

        switch (job.getFrequency()) {
            case ONE_TIME:
                triggerBuilder.withSchedule(SimpleScheduleBuilder.simpleSchedule()
                        .withMisfireHandlingInstructionFireNow());
                break;

            case HOURLY:
                triggerBuilder.withSchedule(SimpleScheduleBuilder.repeatHourlyForever()
                        .withMisfireHandlingInstructionFireNow());
                break;

            case DAILY:
                triggerBuilder.withSchedule(CronScheduleBuilder.cronSchedule("0 0 0 * * ?")
                        .withMisfireHandlingInstructionFireAndProceed());
                break;

            case WEEKLY:
                triggerBuilder.withSchedule(CronScheduleBuilder.cronSchedule("0 0 0 ? * SUN")
                        .withMisfireHandlingInstructionFireAndProceed());
                break;

            case MONTHLY:
                triggerBuilder.withSchedule(SimpleScheduleBuilder.simpleSchedule()
                        .withIntervalInHours(730) // Approximately 30 days
                        .repeatForever()
                        .withMisfireHandlingInstructionFireNow());
                break;

            case CUSTOM:
                if (job.getCronExpression() != null) {
                    triggerBuilder.withSchedule(CronScheduleBuilder.cronSchedule(job.getCronExpression())
                            .withMisfireHandlingInstructionFireAndProceed());
                }
                break;
        }

        return triggerBuilder.build();
    }

    /**
     * Convert LocalDateTime to Date for Quartz using IST timezone
     * @param localDateTime the local date time in IST
     * @return java.util.Date in IST timezone
     */
    private Date convertLocalDateTimeToDate(LocalDateTime localDateTime) {
        return Date.from(localDateTime.atZone(ZoneId.of("Asia/Kolkata")).toInstant());
    }
}

