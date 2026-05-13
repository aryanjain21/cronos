import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { jobsApi } from "../services/api";
import type { Job, CreateJobPayload, JobFrequency } from "../types";
import { X, Loader2, Calendar, Clock } from "lucide-react";
import toast from "react-hot-toast";
import {
  formatIstDateInputValue,
  formatIstDateTime,
  parseBackendDateTime,
} from "../lib/dateTime";

const FREQUENCIES: JobFrequency[] = [
  "ONE_TIME",
  "HOURLY",
  "DAILY",
  "WEEKLY",
  "MONTHLY",
  "CUSTOM",
];
const JOB_TYPES = [
  "EMAIL",
  "DATA_PROCESSING",
  "DATABASE_MAINTENANCE",
  "API_CALL",
  "REPORT",
  "CLEANUP",
  "CUSTOM",
];

interface Props {
  job: Job | null;
  onClose: () => void;
  onSaved: () => void;
}

type FormData = {
  name: string;
  description: string;
  jobType: string;
  jobPayload: string;
  frequency: JobFrequency;
  scheduledDate: string;
  scheduledTime: string;
  cronExpression: string;
  maxRetries: number;
  retryDelaySeconds: number;
};

export default function JobFormModal({ job, onClose, onSaved }: Props) {
  const isEdit = !!job;
  const [executionTimeIST, setExecutionTimeIST] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    defaultValues: {
      name: "",
      description: "",
      jobType: "CUSTOM",
      jobPayload: "{}",
      frequency: "ONE_TIME",
      scheduledDate: "",
      scheduledTime: "09:00",
      cronExpression: "",
      maxRetries: 3,
      retryDelaySeconds: 60,
    },
  });

  const frequency = watch("frequency");
  const scheduledDate = watch("scheduledDate");
  const scheduledTime = watch("scheduledTime");

  // Update IST time preview whenever date/time changes
  useEffect(() => {
    if (scheduledDate && scheduledTime && frequency === "ONE_TIME") {
      const dateTimeStr = `${scheduledDate}T${scheduledTime}`;

      const istDisplay = formatIstDateTime(dateTimeStr, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });

      if (istDisplay) {
        setExecutionTimeIST(`${istDisplay} IST`);
      } else {
        setExecutionTimeIST(null);
      }
    }
  }, [scheduledDate, scheduledTime, frequency]);

  useEffect(() => {
    if (job) {
      const scheduledDateTime = parseBackendDateTime(job.scheduledTime);
      const scheduledDateParts = formatIstDateInputValue(job.scheduledTime);
      reset({
        name: job.name,
        description: job.description ?? "",
        jobType: job.jobType,
        jobPayload: job.jobPayload,
        frequency: job.frequency,
        scheduledDate: scheduledDateTime
          ? (scheduledDateParts?.date ?? "")
          : "",
        scheduledTime: scheduledDateTime
          ? (scheduledDateParts?.time ?? "09:00")
          : "09:00",
        cronExpression: job.cronExpression ?? "",
        maxRetries: job.maxRetries,
        retryDelaySeconds: job.retryDelaySeconds,
      });
    }
  }, [job, reset]);

  const onSubmit = async (data: FormData) => {
    let scheduledDateTime: string | null = null;

    if (
      data.scheduledDate &&
      data.scheduledTime &&
      data.frequency === "ONE_TIME"
    ) {
      // Send a naive LocalDateTime string (no timezone) representing IST to backend
      scheduledDateTime = `${data.scheduledDate}T${data.scheduledTime}:00`;
    }

    const payload: CreateJobPayload = {
      name: data.name,
      description: data.description,
      jobType: data.jobType,
      jobPayload: data.jobPayload,
      frequency: data.frequency,
      scheduledTime: scheduledDateTime,
      cronExpression: data.cronExpression || null,
      maxRetries: Number(data.maxRetries),
      retryDelaySeconds: Number(data.retryDelaySeconds),
    };

    try {
      if (isEdit) {
        await jobsApi.update(job.id, payload);
        toast.success("Job updated successfully");
      } else {
        await jobsApi.create(payload);
        toast.success("Job created successfully");
      }
      onSaved();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      toast.error(msg || "Failed to save job");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e1e3a]">
          <h2 className="text-white font-semibold text-lg">
            {isEdit ? "Edit Job" : "Create New Job"}
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex-1 overflow-y-auto p-6 space-y-5"
        >
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Job Name <span className="text-red-400">*</span>
            </label>
            <input
              {...register("name", { required: "Name is required" })}
              placeholder="e.g. Daily Report Generator"
              className="input-field"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Description
            </label>
            <textarea
              {...register("description")}
              rows={2}
              placeholder="What does this job do?"
              className="input-field resize-none"
            />
          </div>

          {/* Type + Frequency row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Job Type <span className="text-red-400">*</span>
              </label>
              <select
                {...register("jobType", { required: true })}
                className="input-field"
              >
                {JOB_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Frequency <span className="text-red-400">*</span>
              </label>
              <select
                {...register("frequency", { required: true })}
                className="input-field"
              >
                {FREQUENCIES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Scheduled time (ONE_TIME) */}
          {frequency === "ONE_TIME" && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Scheduled Date & Time
              </label>
              <div className="grid grid-cols-2 gap-3 mb-3">
                {/* Date Picker */}
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <input
                    {...register("scheduledDate")}
                    type="date"
                    className="input-field pl-10"
                  />
                </div>

                {/* Time Picker */}
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                    <Clock className="w-4 h-4" />
                  </div>
                  <input
                    {...register("scheduledTime")}
                    type="time"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              {/* IST Preview */}
              {executionTimeIST && (
                <div className="p-3 rounded-lg bg-violet-500/10 border border-violet-500/30">
                  <p className="text-xs text-slate-400 mb-1">
                    Execution Time (IST)
                  </p>
                  <p className="text-sm font-medium text-violet-300">
                    {executionTimeIST}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Cron expression (CUSTOM) */}
          {frequency === "CUSTOM" && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Cron Expression <span className="text-red-400">*</span>
              </label>
              <input
                {...register("cronExpression", {
                  required: frequency === "CUSTOM",
                })}
                placeholder="e.g. 0 0 * * * (every hour)"
                className="input-field font-mono"
              />
              {errors.cronExpression && (
                <p className="mt-1 text-xs text-red-400">
                  Cron expression is required
                </p>
              )}
              <p className="mt-1 text-xs text-slate-500">
                Format: seconds minutes hours day month weekday
              </p>
            </div>
          )}

          {/* Payload */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">
              Job Payload (JSON)
            </label>
            <textarea
              {...register("jobPayload")}
              rows={4}
              placeholder='{"key": "value"}'
              className="input-field font-mono text-sm resize-none"
            />
          </div>

          {/* Retries */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Max Retries
              </label>
              <input
                {...register("maxRetries", { min: 0, max: 10 })}
                type="number"
                min={0}
                max={10}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Retry Delay (seconds)
              </label>
              <input
                {...register("retryDelaySeconds", { min: 0 })}
                type="number"
                min={0}
                className="input-field"
              />
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#1e1e3a]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#1a1a2e] border border-[#2d2d4e] text-slate-300 hover:text-white text-sm transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit(onSubmit)}
            disabled={isSubmitting}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-medium text-sm shadow-lg shadow-violet-500/25 transition-all disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? "Save Changes" : "Create Job"}
          </button>
        </div>
      </div>
    </div>
  );
}
