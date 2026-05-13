package com.chronos.domain.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Job entity representing scheduled jobs
 */
@Entity
@Table(name = "jobs", indexes = {
    @Index(name = "idx_user_id", columnList = "user_id"),
    @Index(name = "idx_status", columnList = "status"),
    @Index(name = "idx_next_execution", columnList = "next_execution_time")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Job {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String name;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false)
    private String jobType; // Type of job: EMAIL, DATA_PROCESSING, DATABASE_MAINTENANCE, CUSTOM, etc.

    @Column(nullable = false, columnDefinition = "TEXT")
    private String jobPayload; // JSON payload containing job-specific parameters

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private JobStatus status = JobStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private JobFrequency frequency = JobFrequency.ONE_TIME;

    @Column
    private String cronExpression; // For custom cron-based scheduling

    @Column
    private LocalDateTime scheduledTime; // For one-time jobs

    @Column
    private LocalDateTime nextExecutionTime; // Next scheduled execution

    @Column
    private LocalDateTime lastExecutionTime;

    @Column
    private Integer retryCount;

    @Column
    @Builder.Default
    private Integer maxRetries = 3;

    @Column
    @Builder.Default
    private Long retryDelaySeconds = 60L;

    @Column
    private LocalDateTime lastFailureTime;

    @Column(length = 2000)
    private String lastFailureReason;

    @Column
    private Integer totalExecutions;

    @Column
    private Integer successfulExecutions;

    @Column
    private Integer failedExecutions;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    public enum JobStatus {
        PENDING,
        SCHEDULED,
        RUNNING,
        COMPLETED,
        FAILED,
        CANCELLED,
        PAUSED
    }

    public enum JobFrequency {
        ONE_TIME,
        HOURLY,
        DAILY,
        WEEKLY,
        MONTHLY,
        CUSTOM
    }
}

