package com.chronos.api.dto;

import com.chronos.domain.entity.Job;
import lombok.*;

import java.time.LocalDateTime;

/**
 * DTO for creating a new job
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateJobDto {
    private String name;
    private String description;
    private String jobType;
    private String jobPayload;
    private Job.JobFrequency frequency;
    private LocalDateTime scheduledTime;
    private String cronExpression;
    private Integer maxRetries;
    private Long retryDelaySeconds;
}

