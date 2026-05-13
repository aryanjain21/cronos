package com.chronos.api.dto;

import com.chronos.domain.entity.Job;
import lombok.*;

import java.time.LocalDateTime;

/**
 * DTO for job response
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class JobDto {
    private Long id;
    private String name;
    private String description;
    private String jobType;
    private String jobPayload;
    private Job.JobStatus status;
    private Job.JobFrequency frequency;
    private LocalDateTime scheduledTime;
    private String cronExpression;
    private LocalDateTime nextExecutionTime;
    private LocalDateTime lastExecutionTime;
    private Integer retryCount;
    private Integer maxRetries;
    private Long retryDelaySeconds;
    private LocalDateTime lastFailureTime;
    private String lastFailureReason;
    private Integer totalExecutions;
    private Integer successfulExecutions;
    private Integer failedExecutions;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

