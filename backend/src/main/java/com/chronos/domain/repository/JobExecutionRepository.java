package com.chronos.domain.repository;

import com.chronos.domain.entity.Job;
import com.chronos.domain.entity.JobExecution;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface JobExecutionRepository extends JpaRepository<JobExecution, Long> {
    Page<JobExecution> findByJob(Job job, Pageable pageable);

    Page<JobExecution> findByJobAndStatus(Job job, JobExecution.ExecutionStatus status, Pageable pageable);

    @Query("SELECT je FROM JobExecution je WHERE je.job = :job ORDER BY je.startedAt DESC LIMIT 1")
    JobExecution findLatestExecution(@Param("job") Job job);

    @Query("SELECT COUNT(je) FROM JobExecution je WHERE je.job = :job AND je.status = 'SUCCESS'")
    long countSuccessfulExecutions(@Param("job") Job job);

    @Query("SELECT COUNT(je) FROM JobExecution je WHERE je.job = :job AND je.status = 'FAILED'")
    long countFailedExecutions(@Param("job") Job job);

    @Query("SELECT je FROM JobExecution je WHERE je.startedAt BETWEEN :startTime AND :endTime")
    List<JobExecution> findExecutionsBetween(@Param("startTime") LocalDateTime startTime, @Param("endTime") LocalDateTime endTime);
}

