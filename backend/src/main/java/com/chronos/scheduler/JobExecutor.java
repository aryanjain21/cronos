package com.chronos.scheduler;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;

/**
 * Job Executor that handles real execution of different job types.
 *
 * Supported job types and their required payload keys:
 *
 * EMAIL          – recipient, subject, body
 * API_CALL       – apiUrl, method (GET/POST/PUT/DELETE), body (optional), contentType (optional)
 * SHELL_COMMAND  – command (space-separated args, no shell), workingDir (optional), timeoutSeconds (optional, default 30)
 * DATA_PROCESSING – dataSource, operation  (template – extend as needed)
 * DATABASE_MAINTENANCE – database, type     (template – extend as needed)
 * LOG_CLEANUP    – logPath, daysOld         (template – extend as needed)
 * CUSTOM         – jobName, parameters      (template – extend as needed)
 */
@Slf4j
@Component
public class JobExecutor {

    /** Commands that are never permitted in SHELL_COMMAND jobs. */
    private static final Set<String> BLOCKED_COMMANDS = Set.of(
            "rm", "sudo", "su", "chmod", "chown", "dd", "mkfs",
            "fdisk", "shutdown", "reboot", "kill", "killall", "pkill",
            "wget", "curl"   // use API_CALL type for HTTP instead
    );

    @Autowired(required = false)
    private JavaMailSender mailSender;

    /**
     * Dispatch execution to the appropriate handler based on jobType.
     */
    public String execute(String jobType, Map<String, Object> payload) throws Exception {
        log.info("Executing job of type: {}", jobType);

        return switch (jobType.toUpperCase()) {
            case "EMAIL"                -> executeEmailJob(payload);
            case "API_CALL"             -> executeApiCallJob(payload);
            case "SHELL_COMMAND"        -> executeShellCommandJob(payload);
            case "DATA_PROCESSING"      -> executeDataProcessingJob(payload);
            case "DATABASE_MAINTENANCE" -> executeDatabaseMaintenanceJob(payload);
            case "LOG_CLEANUP"          -> executeLogCleanupJob(payload);
            case "CUSTOM"               -> executeCustomJob(payload);
            default -> throw new IllegalArgumentException("Unknown job type: " + jobType);
        };
    }

    // -------------------------------------------------------------------------
    // EMAIL – sends a plain-text email via JavaMailSender (SMTP)
    // -------------------------------------------------------------------------
    private String executeEmailJob(Map<String, Object> payload) {
        if (mailSender == null) {
            throw new IllegalStateException(
                    "Email service not configured. Set spring.mail.* properties in application.yml.");
        }

        String recipient = required(payload, "recipient");
        String subject   = required(payload, "subject");
        String body      = required(payload, "body");

        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(recipient);
        message.setSubject(subject);
        message.setText(body);

        mailSender.send(message);
        log.info("Email sent to: {}", recipient);
        return "Email sent successfully to: " + recipient;
    }

    // -------------------------------------------------------------------------
    // API_CALL – makes a real HTTP request using Java's built-in HttpClient
    // -------------------------------------------------------------------------
    private String executeApiCallJob(Map<String, Object> payload) throws IOException, InterruptedException {
        String apiUrl      = required(payload, "apiUrl");
        String method      = payload.getOrDefault("method", "GET").toString().toUpperCase();
        String body        = payload.get("body") != null ? payload.get("body").toString() : "";
        String contentType = payload.getOrDefault("contentType", "application/json").toString();

        HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(30))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();

        HttpRequest.Builder requestBuilder = HttpRequest.newBuilder()
                .uri(URI.create(apiUrl))
                .timeout(Duration.ofSeconds(60))
                .header("Content-Type", contentType)
                .header("User-Agent", "Chronos-JobScheduler/1.0");

        switch (method) {
            case "POST"   -> requestBuilder.POST(HttpRequest.BodyPublishers.ofString(body));
            case "PUT"    -> requestBuilder.PUT(HttpRequest.BodyPublishers.ofString(body));
            case "DELETE" -> requestBuilder.DELETE();
            default       -> requestBuilder.GET();
        }

        HttpResponse<String> response = client.send(requestBuilder.build(), HttpResponse.BodyHandlers.ofString());

        String responseBody = response.body();
        String preview = responseBody.length() > 500
                ? responseBody.substring(0, 500) + "...[truncated]"
                : responseBody;

        log.info("API call {} {} returned HTTP {}", method, apiUrl, response.statusCode());
        return String.format("HTTP %d from %s [%s]: %s", response.statusCode(), apiUrl, method, preview);
    }

    // -------------------------------------------------------------------------
    // SHELL_COMMAND – executes an OS command via ProcessBuilder (no shell)
    //
    // Payload:
    //   command        – space-separated command and arguments (required)
    //   workingDir     – working directory path (optional)
    //   timeoutSeconds – max execution time (optional, default 30)
    //
    // Security: the command is split into tokens and passed directly to
    // ProcessBuilder — no shell is involved, preventing shell injection.
    // Dangerous executables are blocked via the BLOCKED_COMMANDS allowlist.
    // -------------------------------------------------------------------------
    private String executeShellCommandJob(Map<String, Object> payload) throws IOException, InterruptedException {
        String command = required(payload, "command");
        int timeoutSeconds = payload.get("timeoutSeconds") instanceof Number n
                ? n.intValue() : 30;

        List<String> args = Arrays.asList(command.trim().split("\\s+"));
        String executableName = Paths.get(args.get(0)).getFileName().toString().toLowerCase();

        if (BLOCKED_COMMANDS.contains(executableName)) {
            throw new SecurityException("Command not permitted by policy: " + executableName);
        }

        ProcessBuilder pb = new ProcessBuilder(args);
        pb.redirectErrorStream(true); // merge stderr into stdout

        if (payload.get("workingDir") instanceof String dir && !dir.isBlank()) {
            pb.directory(Paths.get(dir).toFile());
        }

        log.info("Executing shell command: {}", command);
        Process process = pb.start();

        boolean finished = process.waitFor(timeoutSeconds, TimeUnit.SECONDS);
        if (!finished) {
            process.destroyForcibly();
            throw new RuntimeException("Command timed out after " + timeoutSeconds + "s: " + command);
        }

        String output = new String(process.getInputStream().readAllBytes()).trim();
        int exitCode = process.exitValue();

        if (exitCode != 0) {
            throw new RuntimeException(
                    "Command exited with code " + exitCode + ". Output: " + output);
        }

        log.info("Shell command completed (exit 0): {}", command);
        return output.isEmpty() ? "Command completed successfully (exit 0)" : output;
    }

    // -------------------------------------------------------------------------
    // DATA_PROCESSING – template; replace with real ETL/pipeline logic
    // -------------------------------------------------------------------------
    private String executeDataProcessingJob(Map<String, Object> payload) {
        String dataSource = required(payload, "dataSource");
        String operation  = required(payload, "operation");
        log.info("Data processing: source={}, operation={}", dataSource, operation);
        // TODO: integrate with your data pipeline (e.g. call a Spark job, run SQL, etc.)
        return "Data processing completed for source: " + dataSource + ", operation: " + operation;
    }

    // -------------------------------------------------------------------------
    // DATABASE_MAINTENANCE – template; replace with real DB maintenance logic
    // -------------------------------------------------------------------------
    private String executeDatabaseMaintenanceJob(Map<String, Object> payload) {
        String database        = required(payload, "database");
        String maintenanceType = required(payload, "type");
        log.info("DB maintenance: type={}, database={}", maintenanceType, database);
        // TODO: run VACUUM, ANALYZE, backup commands, etc. via JDBC or SHELL_COMMAND
        return "Database maintenance '" + maintenanceType + "' completed on: " + database;
    }

    // -------------------------------------------------------------------------
    // LOG_CLEANUP – template; replace with real file-deletion logic
    // -------------------------------------------------------------------------
    private String executeLogCleanupJob(Map<String, Object> payload) {
        String logPath = required(payload, "logPath");
        int daysOld    = payload.get("daysOld") instanceof Number n ? n.intValue() : 7;
        log.info("Log cleanup: path={}, olderThan={} days", logPath, daysOld);
        // TODO: use Files.walk + Files.delete or delegate to a SHELL_COMMAND job
        return "Log cleanup completed for path: " + logPath + " (files older than " + daysOld + " days)";
    }

    // -------------------------------------------------------------------------
    // CUSTOM – template; add any business-specific logic here
    // -------------------------------------------------------------------------
    private String executeCustomJob(Map<String, Object> payload) {
        String jobName   = required(payload, "jobName");
        Object parameters = payload.get("parameters");
        log.info("Custom job: name={}, parameters={}", jobName, parameters);
        // TODO: implement custom business logic
        return "Custom job '" + jobName + "' executed with parameters: " + parameters;
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------
    private String required(Map<String, Object> payload, String key) {
        Object value = payload.get(key);
        if (value == null || value.toString().isBlank()) {
            throw new IllegalArgumentException("Missing required payload field: " + key);
        }
        return value.toString();
    }
}


