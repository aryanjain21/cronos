
import type { JobStatus, ExecutionStatus } from '../types';

const JOB_STATUS_MAP: Record<JobStatus, { label: string; className: string }> = {
  PENDING:   { label: 'Pending',   className: 'bg-slate-500/15 text-slate-300 border-slate-500/30' },
  SCHEDULED: { label: 'Scheduled', className: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
  RUNNING:   { label: 'Running',   className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 animate-pulse' },
  COMPLETED: { label: 'Completed', className: 'bg-teal-500/15 text-teal-300 border-teal-500/30' },
  FAILED:    { label: 'Failed',    className: 'bg-red-500/15 text-red-300 border-red-500/30' },
  CANCELLED: { label: 'Cancelled', className: 'bg-orange-500/15 text-orange-300 border-orange-500/30' },
  PAUSED:    { label: 'Paused',    className: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
};

const EXEC_STATUS_MAP: Record<ExecutionStatus, { label: string; className: string }> = {
  PENDING: { label: 'Pending', className: 'bg-slate-500/15 text-slate-300 border-slate-500/30' },
  RUNNING: { label: 'Running', className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 animate-pulse' },
  SUCCESS: { label: 'Success', className: 'bg-teal-500/15 text-teal-300 border-teal-500/30' },
  FAILED:  { label: 'Failed',  className: 'bg-red-500/15 text-red-300 border-red-500/30' },
  SKIPPED: { label: 'Skipped', className: 'bg-slate-500/15 text-slate-300 border-slate-500/30' },
  TIMEOUT: { label: 'Timeout', className: 'bg-orange-500/15 text-orange-300 border-orange-500/30' },
};

interface StatusBadgeProps {
  status: JobStatus;
}

interface ExecStatusBadgeProps {
  status: ExecutionStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const cfg = JOB_STATUS_MAP[status] ?? { label: status, className: 'bg-slate-500/15 text-slate-300 border-slate-500/30' };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}

export function ExecStatusBadge({ status }: ExecStatusBadgeProps) {
  const cfg = EXEC_STATUS_MAP[status] ?? { label: status, className: 'bg-slate-500/15 text-slate-300 border-slate-500/30' };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}
