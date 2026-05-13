# Deployment Guide

## Table of Contents
1. [Local Development Setup](#local-development-setup)
2. [Docker Deployment](#docker-deployment)
3. [Kubernetes Deployment](#kubernetes-deployment)
4. [Production Deployment](#production-deployment)
5. [Database Backup & Recovery](#database-backup--recovery)

---

## Local Development Setup

### Prerequisites
- Java 21 JDK
- Maven 3.8+
- PostgreSQL 12+
- Git

### Step-by-Step Setup

#### 1. Install PostgreSQL (macOS)
```bash
# Using Homebrew
brew install postgresql@15

# Start PostgreSQL service
brew services start postgresql@15

# Create database and user
createdb chronos_db
createuser -P postgres  # Enter password: postgres
```

#### 2. Clone and Build
```bash
# Clone repository
git clone https://github.com/yourusername/chronos.git
cd chronos/backend

# Build project
mvn clean install

# Run tests
mvn test
```

#### 3. Run Application
```bash
# Option 1: Using Maven
mvn spring-boot:run

# Option 2: Using JAR
mvn clean package -DskipTests
java -jar target/job-scheduler-1.0.0.jar

# Option 3: Using IDE
# Open in IntelliJ IDEA and run ChronosJobSchedulerApplication.java
```

#### 4. Verify Installation
```bash
# Check health
curl http://localhost:8081/api/v3/api-docs

# Access Swagger UI
open http://localhost:8081/api/swagger-ui.html
```

---

## Docker Deployment

### Build Docker Image

```bash
# Navigate to backend directory
cd chronos/backend

# Build the image
docker build -t chronos-job-scheduler:1.0.0 .

# Tag for registry
docker tag chronos-job-scheduler:1.0.0 your-registry/chronos-job-scheduler:1.0.0
```

### Run with Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop services
docker-compose down

# Remove volumes
docker-compose down -v
```

### Run Individual Container

```bash
# Run PostgreSQL
docker run -d \
  --name chronos-postgres \
  -e POSTGRES_DB=chronos_db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  -v postgres_data:/var/lib/postgresql/data \
  postgres:15-alpine

# Run Application
docker run -d \
  --name chronos-app \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://chronos-postgres:5432/chronos_db \
  -e SPRING_DATASOURCE_USERNAME=postgres \
  -e SPRING_DATASOURCE_PASSWORD=postgres \
  --link chronos-postgres:postgres \
  -p 8081:8081 \
  chronos-job-scheduler:1.0.0
```

---

## Kubernetes Deployment

### Prerequisites
- Kubernetes cluster (minikube, EKS, GKE, etc.)
- kubectl configured
- Docker image pushed to registry

### 1. Create Namespace

```yaml
# namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: chronos
```

```bash
kubectl apply -f namespace.yaml
```

### 2. PostgreSQL Deployment

```yaml
# postgres-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: postgres
  namespace: chronos
spec:
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
      - name: postgres
        image: postgres:15-alpine
        ports:
        - containerPort: 5432
        env:
        - name: POSTGRES_DB
          value: chronos_db
        - name: POSTGRES_USER
          value: postgres
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: password
        volumeMounts:
        - name: postgres-storage
          mountPath: /var/lib/postgresql/data
      volumes:
      - name: postgres-storage
        persistentVolumeClaim:
          claimName: postgres-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: postgres
  namespace: chronos
spec:
  ports:
  - port: 5432
  selector:
    app: postgres
  clusterIP: None
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: postgres-pvc
  namespace: chronos
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
```

### 3. Application Deployment

```yaml
# app-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: chronos-app
  namespace: chronos
spec:
  replicas: 3
  selector:
    matchLabels:
      app: chronos-app
  template:
    metadata:
      labels:
        app: chronos-app
    spec:
      containers:
      - name: chronos-app
        image: your-registry/chronos-job-scheduler:1.0.0
        ports:
        - containerPort: 8081
        env:
        - name: SPRING_DATASOURCE_URL
          value: jdbc:postgresql://postgres:5432/chronos_db
        - name: SPRING_DATASOURCE_USERNAME
          value: postgres
        - name: SPRING_DATASOURCE_PASSWORD
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: password
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /api/v3/api-docs
            port: 8081
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /api/v3/api-docs
            port: 8081
          initialDelaySeconds: 20
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: chronos-app-service
  namespace: chronos
spec:
  type: LoadBalancer
  ports:
  - port: 80
    targetPort: 8081
  selector:
    app: chronos-app
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: chronos-app-hpa
  namespace: chronos
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: chronos-app
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

### 4. Create Secret

```bash
# Create secret for database password
kubectl create secret generic db-secret \
  --from-literal=password=postgres \
  -n chronos
```

### 5. Deploy to Kubernetes

```bash
# Apply configurations
kubectl apply -f namespace.yaml
kubectl apply -f postgres-deployment.yaml
kubectl apply -f app-deployment.yaml

# Check status
kubectl get pods -n chronos
kubectl get services -n chronos

# View logs
kubectl logs -n chronos -l app=chronos-app -f

# Port forward for local access
kubectl port-forward -n chronos svc/chronos-app-service 8080:80
```

---

## Production Deployment

### Pre-Deployment Checklist

- [ ] Update `application.yml` with production database credentials
- [ ] Change JWT secret to a long random string
- [ ] Enable HTTPS/SSL certificates
- [ ] Configure proper logging levels
- [ ] Set up database backups
- [ ] Configure monitoring and alerting
- [ ] Perform load testing
- [ ] Security scan the application

### Production Configuration

```yaml
# application-prod.yml
spring:
  application:
    name: chronos-job-scheduler
  
  datasource:
    url: jdbc:postgresql://prod-db.example.com:5432/chronos_db
    username: ${DB_USERNAME}
    password: ${DB_PASSWORD}
    hikari:
      maximum-pool-size: 20
      minimum-idle: 5
      connection-timeout: 30000
  
  jpa:
    hibernate:
      ddl-auto: validate
    show-sql: false
    properties:
      hibernate:
        jdbc:
          batch_size: 20
          fetch_size: 50
  
  security:
    jwt:
      secret: ${JWT_SECRET}
      expiration: 86400000

server:
  port: 8081
  ssl:
    key-store: ${SSL_KEYSTORE_PATH}
    key-store-password: ${SSL_KEYSTORE_PASSWORD}
    key-store-type: PKCS12

logging:
  level:
    root: WARN
    com.chronos: INFO
  file:
    name: /var/log/chronos/application.log
    max-size: 100MB
    max-history: 30
```

### Environment Variables

```bash
# Set environment variables
export SPRING_PROFILES_ACTIVE=prod
export DB_USERNAME=prod_user
export DB_PASSWORD=secure_password_here
export JWT_SECRET=your_very_long_random_secret_key_here
export SSL_KEYSTORE_PATH=/etc/chronos/keystore.p12
export SSL_KEYSTORE_PASSWORD=keystore_password
```

### Running in Production

```bash
# Using systemd service
# /etc/systemd/system/chronos.service

[Unit]
Description=Chronos Job Scheduler
After=network.target

[Service]
Type=simple
User=chronos
WorkingDirectory=/opt/chronos
EnvironmentFile=/etc/chronos/chronos.env
ExecStart=/usr/bin/java -jar /opt/chronos/job-scheduler-1.0.0.jar
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target

# Enable and start service
sudo systemctl daemon-reload
sudo systemctl enable chronos
sudo systemctl start chronos

# Check status
sudo systemctl status chronos

# View logs
sudo journalctl -u chronos -f
```

---

## Database Backup & Recovery

### Manual Backup

```bash
# Backup entire database
pg_dump -U postgres -d chronos_db > chronos_backup_$(date +%Y%m%d_%H%M%S).sql

# Backup with compression
pg_dump -U postgres -d chronos_db | gzip > chronos_backup_$(date +%Y%m%d_%H%M%S).sql.gz

# Backup specific table
pg_dump -U postgres -d chronos_db -t jobs > jobs_backup_$(date +%Y%m%d_%H%M%S).sql
```

### Automated Backup Script

```bash
#!/bin/bash
# backup.sh

BACKUP_DIR="/backups/chronos"
DB_NAME="chronos_db"
DB_USER="postgres"
RETENTION_DAYS=30

# Create backup directory if it doesn't exist
mkdir -p $BACKUP_DIR

# Create backup
BACKUP_FILE="$BACKUP_DIR/chronos_backup_$(date +%Y%m%d_%H%M%S).sql.gz"
pg_dump -U $DB_USER -d $DB_NAME | gzip > $BACKUP_FILE

echo "Backup created: $BACKUP_FILE"

# Remove old backups
find $BACKUP_DIR -name "chronos_backup_*.sql.gz" -mtime +$RETENTION_DAYS -delete

echo "Old backups removed"
```

### Restore from Backup

```bash
# Restore from compressed backup
gunzip < chronos_backup_20240419_120000.sql.gz | psql -U postgres -d chronos_db

# Restore from uncompressed backup
psql -U postgres -d chronos_db < chronos_backup_20240419_120000.sql
```

### Automated Backup with Cron

```bash
# Add to crontab
crontab -e

# Daily backup at 2 AM
0 2 * * * /opt/chronos/backup.sh

# Weekly backup (Sunday at 3 AM)
0 3 * * 0 /opt/chronos/backup.sh
```

---

## Monitoring & Health Checks

### Health Check Endpoint

```bash
curl http://localhost:8081/api/v3/api-docs
```

### Kubernetes Probes

```yaml
livenessProbe:
  httpGet:
    path: /api/v3/api-docs
    port: 8081
  initialDelaySeconds: 30
  periodSeconds: 10
  timeoutSeconds: 5
  failureThreshold: 3

readinessProbe:
  httpGet:
    path: /api/v3/api-docs
    port: 8081
  initialDelaySeconds: 20
  periodSeconds: 5
  timeoutSeconds: 3
  failureThreshold: 2
```

### Monitoring with Prometheus

```yaml
# prometheus-config.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'chronos'
    static_configs:
      - targets: ['localhost:8081']
    metrics_path: '/api/actuator/prometheus'
```

---

## Troubleshooting

### Issue: Database Connection Refused

```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Start PostgreSQL
sudo systemctl start postgresql

# Check connection
psql -U postgres -h localhost -c "SELECT 1"
```

### Issue: High Memory Usage

```bash
# Check JVM memory settings
jps -lm

# Adjust heap size in startup script
java -Xmx1G -Xms512M -jar job-scheduler-1.0.0.jar
```

### Issue: Slow Job Execution

```bash
# Check database indexes
SELECT * FROM pg_indexes WHERE tablename IN ('jobs', 'job_executions');

# Check for missing indexes
CREATE INDEX idx_jobs_next_execution ON jobs(next_execution_time);
```


