package com.chronos.api.dto;

import com.chronos.domain.entity.JobExecution;
import lombok.*;

import java.time.LocalDateTime;

/**
 * DTO for job execution response
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class JobExecutionDto {
    private Long id;
    private Long jobId;
    private JobExecution.ExecutionStatus status;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private Long executionTimeMs;
    private String output;
    private String errorMessage;
    private Integer retryAttempt;
    private Boolean isRetried;
}

