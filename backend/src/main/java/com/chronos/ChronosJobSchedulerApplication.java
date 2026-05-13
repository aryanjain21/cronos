package com.chronos;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Main application entry point for the Chronos Job Scheduler
 */
@SpringBootApplication
@EnableScheduling
public class ChronosJobSchedulerApplication {

    public static void main(String[] args) {
        SpringApplication.run(ChronosJobSchedulerApplication.class, args);
    }
}

