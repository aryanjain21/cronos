package com.chronos.service;

import lombok.*;

/**
 * DTO for job statistics
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class JobStatisticsDto {
    private long totalJobs;
    private long scheduledJobs;
    private long runningJobs;
    private long completedJobs;
    private long failedJobs;
}

