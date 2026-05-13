package com.chronos.api.controller;

import com.chronos.api.dto.ApiResponse;
import com.chronos.api.dto.CreateJobDto;
import com.chronos.api.dto.JobDto;
import com.chronos.domain.entity.Job;
import com.chronos.service.JobService;
import com.chronos.service.JobStatisticsDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

/**
 * Job Controller for managing scheduled jobs
 */
@Slf4j
@RestController
@RequestMapping("/jobs")
@Tag(name = "Jobs", description = "Job scheduling and management endpoints")
@SecurityRequirement(name = "Bearer Authentication")
public class JobController {

    private final JobService jobService;

    public JobController(JobService jobService) {
        this.jobService = jobService;
    }

    /**
     * Get current user ID from security context
     */
    private Long getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getDetails() instanceof com.chronos.security.JwtAuthDetails) {
            return ((com.chronos.security.JwtAuthDetails) auth.getDetails()).getUserId();
        }
        // Fallback for unauthenticated requests (shouldn't happen with @SecurityRequirement)
        return null;
    }

    @PostMapping
    @Operation(summary = "Create a new scheduled job")
    public ResponseEntity<ApiResponse<JobDto>> createJob(@RequestBody CreateJobDto dto) {
        try {
            Long userId = getCurrentUserId();
            if (userId == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(ApiResponse.error("UNAUTHORIZED", "User not authenticated"));
            }
            JobDto response = jobService.createJob(userId, dto);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ApiResponse.success(response, "Job created successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.error("JOB_CREATION_ERROR", e.getMessage()));
        }
    }

    @GetMapping
    @Operation(summary = "Get all jobs for current user")
    public ResponseEntity<ApiResponse<Page<JobDto>>> getAllJobs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            Long userId = getCurrentUserId();
            if (userId == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(ApiResponse.error("UNAUTHORIZED", "User not authenticated"));
            }
            Pageable pageable = PageRequest.of(page, size);
            Page<JobDto> response = jobService.getUserJobs(userId, pageable);
            return ResponseEntity.ok(ApiResponse.success(response, "Jobs retrieved successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("RETRIEVAL_ERROR", e.getMessage()));
        }
    }

    @GetMapping("/{jobId}")
    @Operation(summary = "Get job details by ID")
    public ResponseEntity<ApiResponse<JobDto>> getJobById(@PathVariable Long jobId) {
        try {
            Long userId = getCurrentUserId();
            if (userId == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(ApiResponse.error("UNAUTHORIZED", "User not authenticated"));
            }
            JobDto response = jobService.getJobById(jobId, userId);
            return ResponseEntity.ok(ApiResponse.success(response, "Job retrieved successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(ApiResponse.error("JOB_NOT_FOUND", e.getMessage()));
        }
    }

    @PutMapping("/{jobId}")
    @Operation(summary = "Update a scheduled job")
    public ResponseEntity<ApiResponse<JobDto>> updateJob(@PathVariable Long jobId,
                                                          @RequestBody CreateJobDto dto) {
        try {
            Long userId = getCurrentUserId();
            if (userId == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(ApiResponse.error("UNAUTHORIZED", "User not authenticated"));
            }
            JobDto response = jobService.updateJob(jobId, userId, dto);
            return ResponseEntity.ok(ApiResponse.success(response, "Job updated successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.error("JOB_UPDATE_ERROR", e.getMessage()));
        }
    }

    @DeleteMapping("/{jobId}")
    @Operation(summary = "Delete a scheduled job")
    public ResponseEntity<ApiResponse<Void>> deleteJob(@PathVariable Long jobId) {
        try {
            Long userId = getCurrentUserId();
            if (userId == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(ApiResponse.error("UNAUTHORIZED", "User not authenticated"));
            }
            jobService.deleteJob(jobId, userId);
            return ResponseEntity.ok(ApiResponse.success(null, "Job deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(ApiResponse.error("DELETE_ERROR", e.getMessage()));
        }
    }

    @PostMapping("/{jobId}/cancel")
    @Operation(summary = "Cancel a scheduled job")
    public ResponseEntity<ApiResponse<Void>> cancelJob(@PathVariable Long jobId) {
        try {
            Long userId = getCurrentUserId();
            if (userId == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(ApiResponse.error("UNAUTHORIZED", "User not authenticated"));
            }
            jobService.cancelJob(jobId, userId);
            return ResponseEntity.ok(ApiResponse.success(null, "Job cancelled successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.error("CANCEL_ERROR", e.getMessage()));
        }
    }

    @PostMapping("/{jobId}/pause")
    @Operation(summary = "Pause a scheduled job")
    public ResponseEntity<ApiResponse<Void>> pauseJob(@PathVariable Long jobId) {
        try {
            Long userId = getCurrentUserId();
            if (userId == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(ApiResponse.error("UNAUTHORIZED", "User not authenticated"));
            }
            jobService.pauseJob(jobId, userId);
            return ResponseEntity.ok(ApiResponse.success(null, "Job paused successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.error("PAUSE_ERROR", e.getMessage()));
        }
    }

    @PostMapping("/{jobId}/resume")
    @Operation(summary = "Resume a paused job")
    public ResponseEntity<ApiResponse<Void>> resumeJob(@PathVariable Long jobId) {
        try {
            Long userId = getCurrentUserId();
            if (userId == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(ApiResponse.error("UNAUTHORIZED", "User not authenticated"));
            }
            jobService.resumeJob(jobId, userId);
            return ResponseEntity.ok(ApiResponse.success(null, "Job resumed successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.error("RESUME_ERROR", e.getMessage()));
        }
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "Get jobs by status")
    public ResponseEntity<ApiResponse<Page<JobDto>>> getJobsByStatus(
            @PathVariable Job.JobStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            Long userId = getCurrentUserId();
            if (userId == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(ApiResponse.error("UNAUTHORIZED", "User not authenticated"));
            }
            Pageable pageable = PageRequest.of(page, size);
            Page<JobDto> response = jobService.getJobsByStatus(userId, status, pageable);
            return ResponseEntity.ok(ApiResponse.success(response, "Jobs retrieved successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("RETRIEVAL_ERROR", e.getMessage()));
        }
    }

    @GetMapping("/statistics")
    @Operation(summary = "Get job statistics for current user")
    public ResponseEntity<ApiResponse<JobStatisticsDto>> getStatistics() {
        try {
            Long userId = getCurrentUserId();
            if (userId == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(ApiResponse.error("UNAUTHORIZED", "User not authenticated"));
            }
            JobStatisticsDto response = jobService.getJobStatistics(userId);
            return ResponseEntity.ok(ApiResponse.success(response, "Statistics retrieved successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("STATS_ERROR", e.getMessage()));
        }
    }
}

