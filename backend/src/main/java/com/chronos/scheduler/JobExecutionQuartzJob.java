package com.chronos.scheduler;

import com.chronos.domain.entity.Job;
import com.chronos.domain.entity.JobExecution;
import com.chronos.domain.repository.JobRepository;
import com.chronos.service.JobExecutionService;
import com.chronos.util.DateTimeUtil;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.quartz.JobExecutionContext;
import org.quartz.JobExecutionException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.quartz.QuartzJobBean;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Quartz Job Bean that executes scheduled jobs
 */
@Slf4j
@Component
public class JobExecutionQuartzJob extends QuartzJobBean {

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private JobExecutionService jobExecutionService;

    @Autowired
    private JobExecutor jobExecutor;

    @Autowired
    private ObjectMapper objectMapper;

    @Override
    protected void executeInternal(JobExecutionContext context) throws JobExecutionException {
        Long jobId = context.getJobDetail().getJobDataMap().getLong("jobId");

        try {
            Job job = jobRepository.findById(jobId)
                    .orElseThrow(() -> new JobExecutionException("Job not found: " + jobId));

            // Check if job should run
            if (job.getStatus() == Job.JobStatus.CANCELLED || job.getStatus() == Job.JobStatus.PAUSED) {
                log.debug("Job {} is not in a runnable state: {}", jobId, job.getStatus());
                return;
            }

            // Create execution record
            JobExecution execution = jobExecutionService.createExecution(job);

            try {
                // Mark as running
                jobExecutionService.markAsRunning(execution.getId());
                job.setStatus(Job.JobStatus.RUNNING);
                jobRepository.save(job);

                // Parse job payload
                Map<String, Object> payload = objectMapper.readValue(job.getJobPayload(), Map.class);

                // Execute the job
                String result = jobExecutor.execute(job.getJobType(), payload);

                // Mark as successful
                jobExecutionService.markAsSuccess(execution.getId(), result);
                log.info("Job executed successfully: {}", jobId);

            } catch (Exception e) {
                log.error("Job execution failed: {}", jobId, e);
                jobExecutionService.markAsFailed(execution.getId(), e.getMessage());

                // Handle retry logic
                if (shouldRetry(job)) {
                    retryJob(job);
                } else {
                    job.setStatus(Job.JobStatus.FAILED);
                    jobRepository.save(job);
                }
            }

            // Update next execution time for recurring jobs
            if (job.getFrequency() != Job.JobFrequency.ONE_TIME) {
                job.setNextExecutionTime(calculateNextExecutionTime(job));
                job.setStatus(Job.JobStatus.SCHEDULED);
                jobRepository.save(job);
            }

        } catch (Exception e) {
            log.error("Error in job execution context: {}", jobId, e);
            throw new JobExecutionException("Failed to execute job: " + jobId, e);
        }
    }

    /**
     * Check if job should be retried
     */
    private boolean shouldRetry(Job job) {
        Integer retryCount = job.getRetryCount() != null ? job.getRetryCount() : 0;
        Integer maxRetries = job.getMaxRetries() != null ? job.getMaxRetries() : 3;
        return retryCount < maxRetries;
    }

    /**
     * Retry a failed job
     */
    private void retryJob(Job job) {
        Integer currentRetry = job.getRetryCount() != null ? job.getRetryCount() : 0;
        job.setRetryCount(currentRetry + 1);
        job.setStatus(Job.JobStatus.SCHEDULED);

        // Schedule retry after delay
        Long retryDelaySeconds = job.getRetryDelaySeconds() != null ? job.getRetryDelaySeconds() : 60L;
        job.setNextExecutionTime(DateTimeUtil.now().plusSeconds(retryDelaySeconds));

        jobRepository.save(job);
        log.info("Job scheduled for retry: {}, Attempt: {}", job.getId(), job.getRetryCount());
    }

    /**
     * Calculate next execution time based on frequency
     */
    private LocalDateTime calculateNextExecutionTime(Job job) {
        switch (job.getFrequency()) {
            case HOURLY:
                return DateTimeUtil.now().plusHours(1);
            case DAILY:
                return DateTimeUtil.now().plusDays(1);
            case WEEKLY:
                return DateTimeUtil.now().plusWeeks(1);
            case MONTHLY:
                return DateTimeUtil.now().plusMonths(1);
            default:
                return DateTimeUtil.now().plusMinutes(5);
        }
    }
}

