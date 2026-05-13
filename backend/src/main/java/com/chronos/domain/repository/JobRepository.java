package com.chronos.domain.repository;

import com.chronos.domain.entity.Job;
import com.chronos.domain.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface JobRepository extends JpaRepository<Job, Long> {
    Page<Job> findByUser(User user, Pageable pageable);

    Optional<Job> findByIdAndUser(Long id, User user);

    @Query("SELECT j FROM Job j WHERE j.user = :user AND j.status = :status")
    Page<Job> findByUserAndStatus(@Param("user") User user, @Param("status") Job.JobStatus status, Pageable pageable);

    @Query("SELECT j FROM Job j WHERE j.nextExecutionTime <= :now AND j.status IN ('SCHEDULED', 'PENDING')")
    List<Job> findJobsReadyForExecution(@Param("now") LocalDateTime now);

    @Query("SELECT j FROM Job j WHERE j.user = :user AND j.frequency != 'ONE_TIME' AND j.status = 'SCHEDULED'")
    List<Job> findRecurringJobs(@Param("user") User user);

    long countByUser(User user);

    long countByUserAndStatus(User user, Job.JobStatus status);
}

