package com.chronos.api.controller;

import com.chronos.api.dto.ApiResponse;
import com.chronos.api.dto.JobExecutionDto;
import com.chronos.domain.entity.JobExecution;
import com.chronos.service.JobExecutionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Job Execution Controller for monitoring job executions
 */
@Slf4j
@RestController
@RequestMapping("/jobs/{jobId}/executions")
@Tag(name = "Job Executions", description = "Job execution monitoring endpoints")
@SecurityRequirement(name = "Bearer Authentication")
public class JobExecutionController {

    private final JobExecutionService jobExecutionService;
    private final ModelMapper modelMapper;

    public JobExecutionController(JobExecutionService jobExecutionService, ModelMapper modelMapper) {
        this.jobExecutionService = jobExecutionService;
        this.modelMapper = modelMapper;
    }

    @GetMapping
    @Operation(summary = "Get execution history for a job")
    public ResponseEntity<ApiResponse<Page<JobExecutionDto>>> getExecutionHistory(
            @PathVariable Long jobId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            Pageable pageable = PageRequest.of(page, size);
            Page<JobExecution> executions = jobExecutionService.getExecutionHistory(jobId, pageable);
            Page<JobExecutionDto> response = executions.map(e -> modelMapper.map(e, JobExecutionDto.class));
            return ResponseEntity.ok(ApiResponse.success(response, "Execution history retrieved successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(500)
                    .body(ApiResponse.error("RETRIEVAL_ERROR", e.getMessage()));
        }
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "Get executions by status")
    public ResponseEntity<ApiResponse<Page<JobExecutionDto>>> getExecutionsByStatus(
            @PathVariable Long jobId,
            @PathVariable JobExecution.ExecutionStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            Pageable pageable = PageRequest.of(page, size);
            Page<JobExecution> executions = jobExecutionService.getExecutionsByStatus(jobId, status, pageable);
            Page<JobExecutionDto> response = executions.map(e -> modelMapper.map(e, JobExecutionDto.class));
            return ResponseEntity.ok(ApiResponse.success(response, "Executions retrieved successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(500)
                    .body(ApiResponse.error("RETRIEVAL_ERROR", e.getMessage()));
        }
    }

    @GetMapping("/latest")
    @Operation(summary = "Get the latest execution for a job")
    public ResponseEntity<ApiResponse<JobExecutionDto>> getLatestExecution(@PathVariable Long jobId) {
        try {
            JobExecution execution = jobExecutionService.getLatestExecution(jobId);
            JobExecutionDto response = modelMapper.map(execution, JobExecutionDto.class);
            return ResponseEntity.ok(ApiResponse.success(response, "Latest execution retrieved successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(500)
                    .body(ApiResponse.error("RETRIEVAL_ERROR", e.getMessage()));
        }
    }
}

