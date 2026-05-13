import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { jobsApi, executionsApi } from "../services/api";
import type { Job, JobExecution } from "../types";
import { StatusBadge, ExecStatusBadge } from "../components/StatusBadge";
import {
  ArrowLeft,
  Clock,
  RefreshCw,
  Pause,
  Play,
  XCircle,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle as XIcon,
  Timer,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Zap,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";
import JobFormModal from "../components/JobFormModal";
import ExecutionDetailModal from "../components/ExecutionDetailModal";
import { formatIstDateTime, parseBackendDateTime } from "../lib/dateTime";

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center py-3 border-b border-[#1e1e3a] last:border-0">
      <span className="text-slate-500 text-sm w-44 flex-shrink-0">{label}</span>
      <span className="text-slate-200 text-sm mt-0.5 sm:mt-0">
        {value ?? "—"}
      </span>
    </div>
  );
}

export default function JobDetailPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const id = Number(jobId);

  const [job, setJob] = useState<Job | null>(null);
  const [executions, setExecutions] = useState<JobExecution[]>([]);
  const [execPage, setExecPage] = useState(0);
  const [execTotalPages, setExecTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [execLoading, setExecLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [selectedExec, setSelectedExec] = useState<JobExecution | null>(null);

  const fetchJob = async () => {
    try {
      const data = await jobsApi.getById(id);
      setJob(data);
    } catch {
      toast.error("Failed to load job");
      navigate("/jobs");
    } finally {
      setLoading(false);
    }
  };

  const fetchExecutions = async () => {
    setExecLoading(true);
    try {
      const data = await executionsApi.getHistory(id, execPage, 8);
      setExecutions(data.content);
      setExecTotalPages(data.totalPages);
    } catch {
      // executions might not exist yet
    } finally {
      setExecLoading(false);
    }
  };

  useEffect(() => {
    fetchJob();
  }, [id]);
  useEffect(() => {
    fetchExecutions();
  }, [id, execPage]);

  const handlePause = async () => {
    try {
      await jobsApi.pause(id);
      toast.success("Job paused");
      fetchJob();
    } catch {
      toast.error("Failed");
    }
  };
  const handleResume = async () => {
    try {
      await jobsApi.resume(id);
      toast.success("Job resumed");
      fetchJob();
    } catch {
      toast.error("Failed");
    }
  };
  const handleCancel = async () => {
    try {
      await jobsApi.cancel(id);
      toast.success("Job cancelled");
      fetchJob();
    } catch {
      toast.error("Failed");
    }
  };
  const handleDelete = async () => {
    if (!confirm("Delete this job? This cannot be undone.")) return;
    try {
      await jobsApi.delete(id);
      toast.success("Job deleted");
      navigate("/jobs");
    } catch {
      toast.error("Failed");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!job) return null;

  const successRate = job.totalExecutions
    ? Math.round(((job.successfulExecutions ?? 0) / job.totalExecutions) * 100)
    : 0;

  const canPause = job.status === "SCHEDULED" || job.status === "RUNNING";
  const canResume = job.status === "PAUSED";
  const canCancel = !["CANCELLED", "COMPLETED"].includes(job.status);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-start gap-4">
        <button
          onClick={() => navigate("/jobs")}
          className="mt-1 flex items-center justify-center w-9 h-9 rounded-xl bg-[#1a1a2e] border border-[#2d2d4e] text-slate-400 hover:text-white transition-all flex-shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-white">{job.name}</h1>
            <StatusBadge status={job.status} />
          </div>
          {job.description && (
            <p className="text-slate-400 text-sm mt-1">{job.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
          <button
            onClick={() => {
              fetchJob();
              fetchExecutions();
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1a1a2e] border border-[#2d2d4e] text-slate-400 hover:text-white text-sm transition-all"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowEdit(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1a1a2e] border border-[#2d2d4e] text-slate-300 hover:text-white text-sm transition-all"
          >
            <Pencil className="w-4 h-4" /> Edit
          </button>
          {canPause && (
            <button
              onClick={handlePause}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 text-sm transition-all"
            >
              <Pause className="w-4 h-4" /> Pause
            </button>
          )}
          {canResume && (
            <button
              onClick={handleResume}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 text-sm transition-all"
            >
              <Play className="w-4 h-4" /> Resume
            </button>
          )}
          {canCancel && (
            <button
              onClick={handleCancel}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-300 hover:bg-orange-500/20 text-sm transition-all"
            >
              <XCircle className="w-4 h-4" /> Cancel
            </button>
          )}
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 text-sm transition-all"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl p-4 text-center">
          <p className="text-slate-500 text-xs uppercase tracking-wider mb-2">
            Total Runs
          </p>
          <p className="text-2xl font-bold text-white">
            {job.totalExecutions ?? 0}
          </p>
        </div>
        <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl p-4 text-center">
          <p className="text-slate-500 text-xs uppercase tracking-wider mb-2">
            Success Rate
          </p>
          <p className="text-2xl font-bold text-teal-400">{successRate}%</p>
        </div>
        <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl p-4 text-center">
          <p className="text-slate-500 text-xs uppercase tracking-wider mb-2">
            Successful
          </p>
          <p className="text-2xl font-bold text-teal-400">
            {job.successfulExecutions ?? 0}
          </p>
        </div>
        <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl p-4 text-center">
          <p className="text-slate-500 text-xs uppercase tracking-wider mb-2">
            Failed
          </p>
          <p className="text-2xl font-bold text-red-400">
            {job.failedExecutions ?? 0}
          </p>
        </div>
      </div>

      {/* Info + Details grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Configuration */}
        <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">Configuration</h2>
          <InfoRow label="Job Type" value={job.jobType} />
          <InfoRow label="Frequency" value={job.frequency} />
          <InfoRow label="Cron Expression" value={job.cronExpression} />
          <InfoRow
            label="Scheduled Time"
            value={formatIstDateTime(job.scheduledTime, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
              second: "2-digit",
              hour12: true,
            })}
          />
          <InfoRow label="Max Retries" value={job.maxRetries} />
          <InfoRow
            label="Retry Delay"
            value={job.retryDelaySeconds ? `${job.retryDelaySeconds}s` : null}
          />
          <InfoRow label="Retry Count" value={job.retryCount} />
        </div>

        {/* Timing */}
        <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">Timing</h2>
          <InfoRow
            label="Next Execution"
            value={
              job.nextExecutionTime ? (
                <span className="text-violet-300">
                  {formatIstDateTime(job.nextExecutionTime, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: true,
                  })}
                  <span className="text-slate-500 ml-2 text-xs">
                    (
                    {formatDistanceToNow(
                      parseBackendDateTime(job.nextExecutionTime)!,
                      { addSuffix: true },
                    )}
                    )
                  </span>
                </span>
              ) : null
            }
          />
          <InfoRow
            label="Last Execution"
            value={formatIstDateTime(job.lastExecutionTime, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
              second: "2-digit",
              hour12: true,
            })}
          />
          <InfoRow
            label="Created"
            value={formatIstDateTime(job.createdAt, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
              second: "2-digit",
              hour12: true,
            })}
          />
          <InfoRow
            label="Updated"
            value={formatIstDateTime(job.updatedAt, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
              second: "2-digit",
              hour12: true,
            })}
          />
          {job.lastFailureTime && (
            <InfoRow
              label="Last Failure"
              value={
                <span className="text-red-400">
                  {formatIstDateTime(job.lastFailureTime, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: true,
                  })}
                </span>
              }
            />
          )}
          {job.lastFailureReason && (
            <InfoRow
              label="Failure Reason"
              value={
                <span className="text-red-300 text-xs font-mono">
                  {job.lastFailureReason}
                </span>
              }
            />
          )}
        </div>
      </div>

      {/* Payload */}
      {job.jobPayload && (
        <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-3">Job Payload</h2>
          <pre className="text-sm text-emerald-300 font-mono bg-black/30 rounded-xl p-4 overflow-x-auto">
            {prettyJSON(job.jobPayload)}
          </pre>
        </div>
      )}

      {/* Execution history */}
      <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e1e3a]">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-violet-400" />
            <h2 className="text-white font-semibold">Execution History</h2>
          </div>
        </div>
        {execLoading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : executions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-slate-500">
            <Clock className="w-8 h-8 mb-2 opacity-30" />
            <p className="text-sm">No executions recorded yet.</p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-[#1e1e3a]">
              {executions.map((exec) => (
                <div
                  key={exec.id}
                  className="flex items-center gap-4 px-5 py-3.5 hover:bg-white/[0.02] cursor-pointer transition-colors"
                  onClick={() => setSelectedExec(exec)}
                >
                  <div className="flex-shrink-0">
                    {exec.status === "SUCCESS" ? (
                      <CheckCircle2 className="w-5 h-5 text-teal-400" />
                    ) : exec.status === "FAILED" ? (
                      <XIcon className="w-5 h-5 text-red-400" />
                    ) : exec.status === "RUNNING" ? (
                      <RefreshCw className="w-5 h-5 text-emerald-400 animate-spin" />
                    ) : (
                      <Timer className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <ExecStatusBadge status={exec.status} />
                      {exec.isRetried && (
                        <span className="flex items-center gap-1 text-xs text-amber-400">
                          <RotateCcw className="w-3 h-3" /> Retry #
                          {exec.retryAttempt}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-500 text-xs mt-1">
                      {formatIstDateTime(exec.startedAt, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                        second: "2-digit",
                        hour12: true,
                      })}
                    </p>
                  </div>
                  <div className="text-right text-xs text-slate-400 flex-shrink-0">
                    {exec.executionTimeMs != null
                      ? `${exec.executionTimeMs}ms`
                      : "—"}
                  </div>
                </div>
              ))}
            </div>
            {execTotalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-[#1e1e3a]">
                <p className="text-slate-400 text-sm">
                  Page {execPage + 1} of {execTotalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setExecPage((p) => Math.max(0, p - 1))}
                    disabled={execPage === 0}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1a1a2e] border border-[#2d2d4e] text-slate-300 text-sm disabled:opacity-40 transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() =>
                      setExecPage((p) => Math.min(execTotalPages - 1, p + 1))
                    }
                    disabled={execPage >= execTotalPages - 1}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1a1a2e] border border-[#2d2d4e] text-slate-300 text-sm disabled:opacity-40 transition-all"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {showEdit && (
        <JobFormModal
          job={job}
          onClose={() => setShowEdit(false)}
          onSaved={() => {
            setShowEdit(false);
            fetchJob();
          }}
        />
      )}
      {selectedExec && (
        <ExecutionDetailModal
          execution={selectedExec}
          onClose={() => setSelectedExec(null)}
        />
      )}
    </div>
  );
}

function prettyJSON(raw: string) {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}
