package com.chronos.service;

import com.chronos.api.dto.CreateJobDto;
import com.chronos.api.dto.JobDto;
import com.chronos.domain.entity.Job;
import com.chronos.domain.entity.JobExecution;
import com.chronos.domain.entity.User;
import com.chronos.domain.repository.JobExecutionRepository;
import com.chronos.domain.repository.JobRepository;
import com.chronos.domain.repository.UserRepository;
import com.chronos.util.DateTimeUtil;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Job Service for managing job operations
 */
@Slf4j
@Service
@Transactional
public class JobService {

    private final JobRepository jobRepository;
    private final JobExecutionRepository jobExecutionRepository;
    private final UserRepository userRepository;
    private final ModelMapper modelMapper;
    private final SchedulerService schedulerService;

    public JobService(JobRepository jobRepository, JobExecutionRepository jobExecutionRepository,
                     UserRepository userRepository, ModelMapper modelMapper, SchedulerService schedulerService) {
        this.jobRepository = jobRepository;
        this.jobExecutionRepository = jobExecutionRepository;
        this.userRepository = userRepository;
        this.modelMapper = modelMapper;
        this.schedulerService = schedulerService;
    }

    /**
     * Create a new job
     */
    public JobDto createJob(Long userId, CreateJobDto dto) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        LocalDateTime nextExecutionTime = calculateNextExecutionTime(dto);

        Job job = Job.builder()
                .user(user)
                .name(dto.getName())
                .description(dto.getDescription())
                .jobType(dto.getJobType())
                .jobPayload(dto.getJobPayload())
                .frequency(dto.getFrequency() != null ? dto.getFrequency() : Job.JobFrequency.ONE_TIME)
                .scheduledTime(dto.getScheduledTime())
                .cronExpression(dto.getCronExpression())
                .nextExecutionTime(nextExecutionTime)
                .status(Job.JobStatus.SCHEDULED)
                .maxRetries(dto.getMaxRetries() != null ? dto.getMaxRetries() : 3)
                .retryDelaySeconds(dto.getRetryDelaySeconds() != null ? dto.getRetryDelaySeconds() : 60L)
                .retryCount(0)
                .totalExecutions(0)
                .successfulExecutions(0)
                .failedExecutions(0)
                .build();

        job = jobRepository.save(job);
        log.info("Job created: {} for user: {}", job.getId(), user.getUsername());
        scheduleAfterCommit(job, schedulerService::scheduleJob);

        return convertToDto(job);
    }

    /**
     * Get all jobs for a user with pagination
     */
    @Transactional(readOnly = true)
    public Page<JobDto> getUserJobs(Long userId, Pageable pageable) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        return jobRepository.findByUser(user, pageable)
                .map(this::convertToDto);
    }

    /**
     * Get a specific job by ID
     */
    @Transactional(readOnly = true)
    public JobDto getJobById(Long jobId, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Job job = jobRepository.findByIdAndUser(jobId, user)
                .orElseThrow(() -> new IllegalArgumentException("Job not found"));

        return convertToDto(job);
    }

    /**
     * Update an existing job
     */
    public JobDto updateJob(Long jobId, Long userId, CreateJobDto dto) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Job job = jobRepository.findByIdAndUser(jobId, user)
                .orElseThrow(() -> new IllegalArgumentException("Job not found"));

        job.setName(dto.getName());
        job.setDescription(dto.getDescription());
        job.setJobType(dto.getJobType());
        job.setJobPayload(dto.getJobPayload());
        job.setFrequency(dto.getFrequency() != null ? dto.getFrequency() : job.getFrequency());
        job.setScheduledTime(dto.getScheduledTime());
        job.setCronExpression(dto.getCronExpression());
        job.setMaxRetries(dto.getMaxRetries() != null ? dto.getMaxRetries() : job.getMaxRetries());
        job.setRetryDelaySeconds(dto.getRetryDelaySeconds() != null ? dto.getRetryDelaySeconds() : job.getRetryDelaySeconds());

        job.setNextExecutionTime(calculateNextExecutionTime(dto));
        job = jobRepository.save(job);
        scheduleAfterCommit(job, schedulerService::rescheduleJob);

        log.info("Job updated: {} for user: {}", job.getId(), user.getUsername());
        return convertToDto(job);
    }

    /**
     * Cancel a job
     */
    public void cancelJob(Long jobId, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Job job = jobRepository.findByIdAndUser(jobId, user)
                .orElseThrow(() -> new IllegalArgumentException("Job not found"));

        job.setStatus(Job.JobStatus.CANCELLED);
        jobRepository.save(job);

        // Remove from Quartz scheduler
        schedulerService.deleteJob(job);

        log.info("Job cancelled: {} for user: {}", job.getId(), user.getUsername());
    }

    /**
     * Pause a job
     */
    public void pauseJob(Long jobId, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Job job = jobRepository.findByIdAndUser(jobId, user)
                .orElseThrow(() -> new IllegalArgumentException("Job not found"));

        job.setStatus(Job.JobStatus.PAUSED);
        jobRepository.save(job);

        // Pause in Quartz scheduler
        schedulerService.pauseJob(job);

        log.info("Job paused: {} for user: {}", job.getId(), user.getUsername());
    }

    /**
     * Resume a paused job
     */
    public void resumeJob(Long jobId, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Job job = jobRepository.findByIdAndUser(jobId, user)
                .orElseThrow(() -> new IllegalArgumentException("Job not found"));

        job.setStatus(Job.JobStatus.SCHEDULED);
        jobRepository.save(job);

        // Resume in Quartz scheduler
        schedulerService.resumeJob(job);

        log.info("Job resumed: {} for user: {}", job.getId(), user.getUsername());
    }

    /**
     * Get jobs by status
     */
    @Transactional(readOnly = true)
    public Page<JobDto> getJobsByStatus(Long userId, Job.JobStatus status, Pageable pageable) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        return jobRepository.findByUserAndStatus(user, status, pageable)
                .map(this::convertToDto);
    }

    /**
     * Delete a job
     */
    public void deleteJob(Long jobId, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Job job = jobRepository.findByIdAndUser(jobId, user)
                .orElseThrow(() -> new IllegalArgumentException("Job not found"));

        schedulerService.deleteJob(job);
        jobRepository.delete(job);

        log.info("Job deleted: {} for user: {}", job.getId(), user.getUsername());
    }

    /**
     * Calculate next execution time based on frequency and cron expression
     */
    private LocalDateTime calculateNextExecutionTime(CreateJobDto dto) {
        if (dto.getFrequency() == Job.JobFrequency.ONE_TIME && dto.getScheduledTime() != null) {
            return dto.getScheduledTime();
        }

        if (dto.getFrequency() == Job.JobFrequency.HOURLY) {
                        return DateTimeUtil.now().plusHours(1);
        } else if (dto.getFrequency() == Job.JobFrequency.DAILY) {
                        return DateTimeUtil.now().plusDays(1);
        } else if (dto.getFrequency() == Job.JobFrequency.WEEKLY) {
                        return DateTimeUtil.now().plusWeeks(1);
        } else if (dto.getFrequency() == Job.JobFrequency.MONTHLY) {
                        return DateTimeUtil.now().plusMonths(1);
        }

                return DateTimeUtil.now().plusMinutes(5);
    }

    /**
     * Convert Job entity to JobDto
     */
    private JobDto convertToDto(Job job) {
        return modelMapper.map(job, JobDto.class);
    }

        private void scheduleAfterCommit(Job job, java.util.function.Consumer<Job> action) {
                if (TransactionSynchronizationManager.isActualTransactionActive()) {
                        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                                @Override
                                public void afterCommit() {
                                        action.accept(job);
                                }
                        });
                        return;
                }

                action.accept(job);
        }

    /**
     * Get job statistics for a user
     */
    @Transactional(readOnly = true)
    public JobStatisticsDto getJobStatistics(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        long totalJobs = jobRepository.countByUser(user);
        long scheduledJobs = jobRepository.countByUserAndStatus(user, Job.JobStatus.SCHEDULED);
        long runningJobs = jobRepository.countByUserAndStatus(user, Job.JobStatus.RUNNING);
        long completedJobs = jobRepository.countByUserAndStatus(user, Job.JobStatus.COMPLETED);
        long failedJobs = jobRepository.countByUserAndStatus(user, Job.JobStatus.FAILED);

        return JobStatisticsDto.builder()
                .totalJobs(totalJobs)
                .scheduledJobs(scheduledJobs)
                .runningJobs(runningJobs)
                .completedJobs(completedJobs)
                .failedJobs(failedJobs)
                .build();
    }
}

