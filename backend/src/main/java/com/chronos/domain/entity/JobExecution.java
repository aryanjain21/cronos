package com.chronos.domain.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * JobExecution entity representing individual job execution records
 */
@Entity
@Table(name = "job_executions", indexes = {
    @Index(name = "idx_job_id", columnList = "job_id"),
    @Index(name = "idx_execution_status", columnList = "status"),
    @Index(name = "idx_execution_time", columnList = "started_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class JobExecution {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "job_id", nullable = false)
    private Job job;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private ExecutionStatus status = ExecutionStatus.PENDING;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime startedAt;

    @Column
    private LocalDateTime completedAt;

    @Column
    private Long executionTimeMs;

    @Column(length = 4000)
    private String output;

    @Column(length = 4000)
    private String errorMessage;

    @Column
    private Integer retryAttempt;

    @Column
    private Boolean isRetried;

    public enum ExecutionStatus {
        PENDING,
        RUNNING,
        SUCCESS,
        FAILED,
        SKIPPED,
        TIMEOUT
    }
}

