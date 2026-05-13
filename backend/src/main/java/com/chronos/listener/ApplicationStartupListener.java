package com.chronos.listener;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Application startup listener for initialization tasks
 */
@Slf4j
@Component
public class ApplicationStartupListener {

    @EventListener(ApplicationReadyEvent.class)
    public void onApplicationReady() {
        log.info("╔════════════════════════════════════════════════════════════════╗");
        log.info("║     Welcome to Chronos - Job Scheduling System v1.0.0        ║");
        log.info("╚════════════════════════════════════════════════════════════════╝");
        log.info("");
        log.info("✓ Application started successfully!");
        log.info("✓ API Documentation: http://localhost:8080/api/swagger-ui.html");
        log.info("✓ API Docs JSON: http://localhost:8080/api/v3/api-docs");
        log.info("");
        log.info("Available Endpoints:");
        log.info("  - POST   /api/auth/register - Register new user");
        log.info("  - POST   /api/auth/login - Login user");
        log.info("  - GET    /api/jobs - List all jobs");
        log.info("  - POST   /api/jobs - Create new job");
        log.info("  - GET    /api/jobs/{id} - Get job details");
        log.info("  - PUT    /api/jobs/{id} - Update job");
        log.info("  - DELETE /api/jobs/{id} - Delete job");
        log.info("  - POST   /api/jobs/{id}/cancel - Cancel job");
        log.info("  - POST   /api/jobs/{id}/pause - Pause job");
        log.info("  - POST   /api/jobs/{id}/resume - Resume job");
        log.info("  - GET    /api/jobs/{id}/executions - Get execution history");
        log.info("");
    }
}

