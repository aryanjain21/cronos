package com.chronos.service;

import com.chronos.domain.entity.Job;
import com.chronos.domain.entity.JobExecution;
import com.chronos.domain.repository.JobExecutionRepository;
import com.chronos.domain.repository.JobRepository;
import com.chronos.util.DateTimeUtil;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * Job Execution Service for managing job execution records
 */
@Slf4j
@Service
@Transactional
public class JobExecutionService {

    private final JobExecutionRepository jobExecutionRepository;
    private final JobRepository jobRepository;
    private final ModelMapper modelMapper;

    public JobExecutionService(JobExecutionRepository jobExecutionRepository,
                               JobRepository jobRepository, ModelMapper modelMapper) {
        this.jobExecutionRepository = jobExecutionRepository;
        this.jobRepository = jobRepository;
        this.modelMapper = modelMapper;
    }

    /**
     * Create a new job execution record
     */
    public JobExecution createExecution(Job job) {
        JobExecution execution = JobExecution.builder()
                .job(job)
                .status(JobExecution.ExecutionStatus.PENDING)
                .retryAttempt(0)
                .isRetried(false)
                .build();

        return jobExecutionRepository.save(execution);
    }

    /**
     * Mark execution as running
     */
    public void markAsRunning(Long executionId) {
        JobExecution execution = jobExecutionRepository.findById(executionId)
                .orElseThrow(() -> new IllegalArgumentException("Execution not found"));

        execution.setStatus(JobExecution.ExecutionStatus.RUNNING);
        jobExecutionRepository.save(execution);
    }

    /**
     * Mark execution as successful
     */
    public void markAsSuccess(Long executionId, String output) {
        JobExecution execution = jobExecutionRepository.findById(executionId)
                .orElseThrow(() -> new IllegalArgumentException("Execution not found"));

        // Calculate execution time using IST timezone (Asia/Kolkata)
        long executionTime = System.currentTimeMillis() - execution.getStartedAt()
                .atZone(java.time.ZoneId.of("Asia/Kolkata")).toInstant().toEpochMilli();

        execution.setStatus(JobExecution.ExecutionStatus.SUCCESS);
        execution.setCompletedAt(DateTimeUtil.now());
        execution.setExecutionTimeMs(executionTime);
        execution.setOutput(output);

        jobExecutionRepository.save(execution);

        // Update job statistics
        Job job = execution.getJob();
        job.setLastExecutionTime(DateTimeUtil.now());
        job.setTotalExecutions(job.getTotalExecutions() != null ? job.getTotalExecutions() + 1 : 1);
        job.setSuccessfulExecutions(job.getSuccessfulExecutions() != null ? job.getSuccessfulExecutions() + 1 : 1);
        job.setStatus(Job.JobStatus.COMPLETED);
        jobRepository.save(job);

        log.info("Execution marked as successful: {}", executionId);
    }

    /**
     * Mark execution as failed
     */
    public void markAsFailed(Long executionId, String errorMessage) {
        JobExecution execution = jobExecutionRepository.findById(executionId)
                .orElseThrow(() -> new IllegalArgumentException("Execution not found"));

        // Calculate execution time using IST timezone (Asia/Kolkata)
        long executionTime = System.currentTimeMillis() - execution.getStartedAt()
                .atZone(java.time.ZoneId.of("Asia/Kolkata")).toInstant().toEpochMilli();

        execution.setStatus(JobExecution.ExecutionStatus.FAILED);
        execution.setCompletedAt(DateTimeUtil.now());
        execution.setExecutionTimeMs(executionTime);
        execution.setErrorMessage(errorMessage);

        jobExecutionRepository.save(execution);

        // Update job statistics
        Job job = execution.getJob();
        job.setLastExecutionTime(DateTimeUtil.now());
        job.setLastFailureTime(DateTimeUtil.now());
        job.setLastFailureReason(errorMessage);
        job.setTotalExecutions(job.getTotalExecutions() != null ? job.getTotalExecutions() + 1 : 1);
        job.setFailedExecutions(job.getFailedExecutions() != null ? job.getFailedExecutions() + 1 : 1);
        job.setRetryCount(job.getRetryCount() != null ? job.getRetryCount() + 1 : 1);
        job.setStatus(Job.JobStatus.FAILED);
        jobRepository.save(job);

        log.error("Execution marked as failed: {}, Error: {}", executionId, errorMessage);
    }

    /**
     * Get execution history for a job
     */
    @Transactional(readOnly = true)
    public Page<JobExecution> getExecutionHistory(Long jobId, Pageable pageable) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new IllegalArgumentException("Job not found"));

        return jobExecutionRepository.findByJob(job, pageable);
    }

    /**
     * Get executions by status
     */
    @Transactional(readOnly = true)
    public Page<JobExecution> getExecutionsByStatus(Long jobId, JobExecution.ExecutionStatus status, Pageable pageable) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new IllegalArgumentException("Job not found"));

        return jobExecutionRepository.findByJobAndStatus(job, status, pageable);
    }

    /**
     * Get latest execution for a job
     */
    @Transactional(readOnly = true)
    public JobExecution getLatestExecution(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new IllegalArgumentException("Job not found"));

        return jobExecutionRepository.findLatestExecution(job);
    }
}

