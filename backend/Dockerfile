FROM eclipse-temurin:21-jdk-jammy AS builder

WORKDIR /build

# Install Maven
RUN apt-get update && apt-get install -y maven && rm -rf /var/lib/apt/lists/*

# Copy project files
COPY pom.xml .
COPY src ./src

# Build (skip tests for faster Docker builds)
RUN mvn clean package -DskipTests && \
    mv target/job-scheduler-1.0.0.jar app.jar

# Final stage - runtime image
FROM eclipse-temurin:21-jre-jammy

WORKDIR /app

# Copy compiled JAR from builder stage
COPY --from=builder /build/app.jar .

# Expose port
EXPOSE 8081

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=5 \
  CMD curl -f http://localhost:8081/actuator/health || exit 1

# Run application
ENTRYPOINT ["java", "-jar", "app.jar"]
