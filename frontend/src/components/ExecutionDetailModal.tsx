import type { JobExecution } from "../types";
import { ExecStatusBadge } from "./StatusBadge";
import { X, Clock, Timer, RotateCcw } from "lucide-react";
import { formatIstDateTime } from "../lib/dateTime";

interface Props {
  execution: JobExecution;
  onClose: () => void;
}

function prettyJSON(raw: string) {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export default function ExecutionDetailModal({ execution, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl shadow-2xl w-full max-w-xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e1e3a]">
          <div className="flex items-center gap-3">
            <h2 className="text-white font-semibold">
              Execution #{execution.id}
            </h2>
            <ExecStatusBadge status={execution.status} />
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Meta */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#1a1a2e] rounded-xl p-4">
              <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
                <Clock className="w-3.5 h-3.5" /> Started
              </div>
              <p className="text-white text-sm">
                {formatIstDateTime(execution.startedAt, {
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
            <div className="bg-[#1a1a2e] rounded-xl p-4">
              <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
                <Timer className="w-3.5 h-3.5" /> Duration
              </div>
              <p className="text-white text-sm">
                {execution.executionTimeMs != null
                  ? `${execution.executionTimeMs}ms`
                  : "—"}
              </p>
            </div>
            {execution.completedAt && (
              <div className="bg-[#1a1a2e] rounded-xl p-4">
                <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
                  <Clock className="w-3.5 h-3.5" /> Completed
                </div>
                <p className="text-white text-sm">
                  {formatIstDateTime(execution.completedAt, {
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
            )}
            {execution.isRetried && (
              <div className="bg-[#1a1a2e] rounded-xl p-4">
                <div className="flex items-center gap-2 text-amber-400 text-xs mb-2">
                  <RotateCcw className="w-3.5 h-3.5" /> Retry
                </div>
                <p className="text-white text-sm">
                  Attempt #{execution.retryAttempt}
                </p>
              </div>
            )}
          </div>

          {/* Output */}
          {execution.output && (
            <div>
              <h3 className="text-slate-400 text-xs uppercase tracking-wider mb-2">
                Output
              </h3>
              <pre className="text-sm text-emerald-300 font-mono bg-black/30 rounded-xl p-4 overflow-x-auto max-h-48">
                {prettyJSON(execution.output)}
              </pre>
            </div>
          )}

          {/* Error */}
          {execution.errorMessage && (
            <div>
              <h3 className="text-slate-400 text-xs uppercase tracking-wider mb-2">
                Error
              </h3>
              <pre className="text-sm text-red-300 font-mono bg-red-950/20 border border-red-500/20 rounded-xl p-4 overflow-x-auto max-h-48">
                {execution.errorMessage}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
