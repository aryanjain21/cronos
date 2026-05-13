export type JobStatus =
  | "PENDING"
  | "SCHEDULED"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED"
  | "PAUSED";

export type JobFrequency =
  | "ONE_TIME"
  | "HOURLY"
  | "DAILY"
  | "WEEKLY"
  | "MONTHLY"
  | "CUSTOM";

export type ExecutionStatus =
  | "PENDING"
  | "RUNNING"
  | "SUCCESS"
  | "FAILED"
  | "SKIPPED"
  | "TIMEOUT";

export interface Job {
  id: number;
  name: string;
  description: string;
  jobType: string;
  jobPayload: string;
  status: JobStatus;
  frequency: JobFrequency;
  scheduledTime: string | null;
  cronExpression: string | null;
  nextExecutionTime: string | null;
  lastExecutionTime: string | null;
  retryCount: number;
  maxRetries: number;
  retryDelaySeconds: number;
  lastFailureTime: string | null;
  lastFailureReason: string | null;
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  createdAt: string;
  updatedAt: string;
}

export interface JobExecution {
  id: number;
  jobId: number;
  status: ExecutionStatus;
  startedAt: string;
  completedAt: string | null;
  executionTimeMs: number | null;
  output: string | null;
  errorMessage: string | null;
  retryAttempt: number;
  isRetried: boolean;
}

export interface JobStatistics {
  totalJobs: number;
  scheduledJobs: number;
  runningJobs: number;
  completedJobs: number;
  failedJobs: number;
}

export interface CreateJobPayload {
  name: string;
  description: string;
  jobType: string;
  jobPayload: string;
  frequency: JobFrequency;
  scheduledTime: string | null;
  cronExpression: string | null;
  maxRetries: number;
  retryDelaySeconds: number;
}

export interface AuthUser {
  token: string;
  username: string;
  email: string;
  userId: number;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
  errorCode?: string;
}
