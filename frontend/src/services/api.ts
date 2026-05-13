import api from "../lib/axios";
import type {
  ApiResponse,
  AuthUser,
  CreateJobPayload,
  Job,
  JobExecution,
  JobStatistics,
  Page,
} from "../types";

// ─── Auth ───────────────────────────────────────────────────────────────────

export const authApi = {
  login: async (username: string, password: string): Promise<AuthUser> => {
    const res = await api.post<ApiResponse<AuthUser>>("/auth/login", {
      username,
      password,
    });
    return res.data.data;
  },

  register: async (
    username: string,
    email: string,
    password: string,
  ): Promise<AuthUser> => {
    const res = await api.post<ApiResponse<AuthUser>>("/auth/register", {
      username,
      email,
      password,
    });
    return res.data.data;
  },
};

// ─── Jobs ────────────────────────────────────────────────────────────────────

export const jobsApi = {
  getAll: async (page = 0, size = 10): Promise<Page<Job>> => {
    const res = await api.get<ApiResponse<Page<Job>>>(
      `/jobs?page=${page}&size=${size}`,
    );
    return res.data.data;
  },

  getById: async (id: number): Promise<Job> => {
    const res = await api.get<ApiResponse<Job>>(`/jobs/${id}`);
    return res.data.data;
  },

  create: async (payload: CreateJobPayload): Promise<Job> => {
    const res = await api.post<ApiResponse<Job>>("/jobs", payload);
    return res.data.data;
  },

  update: async (id: number, payload: CreateJobPayload): Promise<Job> => {
    const res = await api.put<ApiResponse<Job>>(`/jobs/${id}`, payload);
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/jobs/${id}`);
  },

  cancel: async (id: number): Promise<void> => {
    await api.post(`/jobs/${id}/cancel`);
  },

  pause: async (id: number): Promise<void> => {
    await api.post(`/jobs/${id}/pause`);
  },

  resume: async (id: number): Promise<void> => {
    await api.post(`/jobs/${id}/resume`);
  },

  getStatistics: async (): Promise<JobStatistics> => {
    const res = await api.get<ApiResponse<JobStatistics>>("/jobs/statistics");
    return res.data.data;
  },

  getByStatus: async (
    status: string,
    page = 0,
    size = 10,
  ): Promise<Page<Job>> => {
    const res = await api.get<ApiResponse<Page<Job>>>(
      `/jobs/status/${status}?page=${page}&size=${size}`,
    );
    return res.data.data;
  },
};

// ─── Executions ─────────────────────────────────────────────────────────────

export const executionsApi = {
  getHistory: async (
    jobId: number,
    page = 0,
    size = 10,
  ): Promise<Page<JobExecution>> => {
    const res = await api.get<ApiResponse<Page<JobExecution>>>(
      `/jobs/${jobId}/executions?page=${page}&size=${size}`,
    );
    return res.data.data;
  },

  getByStatus: async (
    jobId: number,
    status: string,
    page = 0,
    size = 10,
  ): Promise<Page<JobExecution>> => {
    const res = await api.get<ApiResponse<Page<JobExecution>>>(
      `/jobs/${jobId}/executions/status/${status}?page=${page}&size=${size}`,
    );
    return res.data.data;
  },

  getLatest: async (jobId: number): Promise<JobExecution> => {
    const res = await api.get<ApiResponse<JobExecution>>(
      `/jobs/${jobId}/executions/latest`,
    );
    return res.data.data;
  },
};
