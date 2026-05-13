import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { jobsApi } from "../services/api";
import type { Job } from "../types";
import { StatusBadge } from "../components/StatusBadge";
import {
  Plus,
  Search,
  RefreshCw,
  Trash2,
  Pause,
  Play,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  MoreVertical,
} from "lucide-react";
import { formatIstDateTime } from "../lib/dateTime";
import toast from "react-hot-toast";
import JobFormModal from "../components/JobFormModal";
import { Menu, Transition } from "@headlessui/react";
import { Fragment } from "react";

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: "All", value: "" },
  { label: "Scheduled", value: "SCHEDULED" },
  { label: "Running", value: "RUNNING" },
  { label: "Completed", value: "COMPLETED" },
  { label: "Failed", value: "FAILED" },
  { label: "Paused", value: "PAUSED" },
  { label: "Pending", value: "PENDING" },
];

export default function JobsPage() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editJob, setEditJob] = useState<Job | null>(null);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const data = statusFilter
        ? await jobsApi.getByStatus(statusFilter, page, 10)
        : await jobsApi.getAll(page, 10);
      setJobs(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch {
      toast.error("Failed to load jobs");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this job? This action cannot be undone.")) return;
    try {
      await jobsApi.delete(id);
      toast.success("Job deleted");
      fetchJobs();
    } catch {
      toast.error("Failed to delete job");
    }
  };

  const handlePause = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await jobsApi.pause(id);
      toast.success("Job paused");
      fetchJobs();
    } catch {
      toast.error("Failed to pause job");
    }
  };

  const handleResume = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await jobsApi.resume(id);
      toast.success("Job resumed");
      fetchJobs();
    } catch {
      toast.error("Failed to resume job");
    }
  };

  const handleCancel = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await jobsApi.cancel(id);
      toast.success("Job cancelled");
      fetchJobs();
    } catch {
      toast.error("Failed to cancel job");
    }
  };

  const filteredJobs = search
    ? jobs.filter(
        (j) =>
          j.name.toLowerCase().includes(search.toLowerCase()) ||
          j.jobType.toLowerCase().includes(search.toLowerCase()),
      )
    : jobs;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Jobs</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {totalElements} jobs total
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchJobs}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#1a1a2e] border border-[#2d2d4e] text-slate-300 hover:text-white text-sm transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={() => {
              setEditJob(null);
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-medium text-sm shadow-lg shadow-violet-500/25 transition-all"
          >
            <Plus className="w-4 h-4" />
            New Job
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search jobs…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#0f0f1a] border border-[#1e1e3a] text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all text-sm"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => {
                setStatusFilter(f.value);
                setPage(0);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                statusFilter === f.value
                  ? "bg-violet-600/20 border-violet-500/40 text-violet-300"
                  : "bg-[#0f0f1a] border-[#1e1e3a] text-slate-400 hover:border-[#2d2d4e] hover:text-slate-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500">
            <Briefcase className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm">No jobs found.</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#1e1e3a]">
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3">
                      Name
                    </th>
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3">
                      Type
                    </th>
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3">
                      Status
                    </th>
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3">
                      Frequency
                    </th>
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3">
                      Next Run
                    </th>
                    <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3">
                      Executions
                    </th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e1e3a]">
                  {filteredJobs.map((job) => (
                    <tr
                      key={job.id}
                      className="hover:bg-white/[0.02] cursor-pointer transition-colors"
                      onClick={() => navigate(`/jobs/${job.id}`)}
                    >
                      <td className="px-5 py-3.5">
                        <p className="text-white text-sm font-medium">
                          {job.name}
                        </p>
                        <p className="text-slate-500 text-xs mt-0.5 truncate max-w-xs">
                          {job.description}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-300 text-sm">
                        {job.jobType}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={job.status} />
                      </td>
                      <td className="px-5 py-3.5 text-slate-300 text-sm">
                        {job.frequency}
                      </td>
                      <td className="px-5 py-3.5 text-slate-300 text-sm">
                        {job.nextExecutionTime
                          ? formatIstDateTime(job.nextExecutionTime, {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: false,
                            })
                          : "—"}
                      </td>
                      <td className="px-5 py-3.5 text-sm">
                        <span className="text-teal-400">
                          {job.successfulExecutions ?? 0}
                        </span>
                        <span className="text-slate-500 mx-1">/</span>
                        <span className="text-red-400">
                          {job.failedExecutions ?? 0}
                        </span>
                        <span className="text-slate-500 text-xs ml-1">
                          total {job.totalExecutions ?? 0}
                        </span>
                      </td>
                      <td
                        className="px-5 py-3.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <JobActionMenu
                          job={job}
                          onEdit={(j) => {
                            setEditJob(j);
                            setShowModal(true);
                          }}
                          onPause={handlePause}
                          onResume={handleResume}
                          onCancel={handleCancel}
                          onDelete={handleDelete}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-[#1e1e3a]">
              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className="p-4 hover:bg-white/[0.02] cursor-pointer transition-colors"
                  onClick={() => navigate(`/jobs/${job.id}`)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium">
                        {job.name}
                      </p>
                      <p className="text-slate-500 text-xs mt-0.5">
                        {job.jobType} · {job.frequency}
                      </p>
                    </div>
                    <StatusBadge status={job.status} />
                  </div>
                  <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                    <span>
                      Next:{" "}
                      {job.nextExecutionTime
                        ? formatIstDateTime(job.nextExecutionTime, {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: false,
                          })
                        : "—"}
                    </span>
                    <span className="text-teal-400">
                      {job.successfulExecutions ?? 0} ✓
                    </span>
                    <span className="text-red-400">
                      {job.failedExecutions ?? 0} ✗
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-[#1e1e3a]">
            <p className="text-slate-400 text-sm">
              Page {page + 1} of {totalPages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1a1a2e] border border-[#2d2d4e] text-slate-300 hover:text-white text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1a1a2e] border border-[#2d2d4e] text-slate-300 hover:text-white text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <JobFormModal
          job={editJob}
          onClose={() => setShowModal(false)}
          onSaved={() => {
            setShowModal(false);
            fetchJobs();
          }}
        />
      )}
    </div>
  );
}

// ─── Action menu ─────────────────────────────────────────────────────────────

interface ActionMenuProps {
  job: Job;
  onEdit: (job: Job) => void;
  onPause: (id: number, e: React.MouseEvent) => void;
  onResume: (id: number, e: React.MouseEvent) => void;
  onCancel: (id: number, e: React.MouseEvent) => void;
  onDelete: (id: number, e: React.MouseEvent) => void;
}

function JobActionMenu({
  job,
  onEdit,
  onPause,
  onResume,
  onCancel,
  onDelete,
}: ActionMenuProps) {
  const canPause = job.status === "SCHEDULED" || job.status === "RUNNING";
  const canResume = job.status === "PAUSED";
  const canCancel = !["CANCELLED", "COMPLETED"].includes(job.status);

  return (
    <Menu as="div" className="relative">
      <Menu.Button className="flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-all">
        <MoreVertical className="w-4 h-4" />
      </Menu.Button>
      <Transition
        as={Fragment}
        enter="transition ease-out duration-100"
        enterFrom="transform opacity-0 scale-95"
        enterTo="transform opacity-100 scale-100"
        leave="transition ease-in duration-75"
        leaveFrom="transform opacity-100 scale-100"
        leaveTo="transform opacity-0 scale-95"
      >
        <Menu.Items className="absolute right-0 z-10 mt-1 w-44 rounded-xl bg-[#1a1a2e] border border-[#2d2d4e] shadow-2xl overflow-hidden focus:outline-none">
          <Menu.Item>
            {({ active }) => (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(job);
                }}
                className={`flex items-center gap-2 w-full px-4 py-2.5 text-sm text-left ${active ? "bg-white/10 text-white" : "text-slate-300"}`}
              >
                Edit
              </button>
            )}
          </Menu.Item>
          {canPause && (
            <Menu.Item>
              {({ active }) => (
                <button
                  onClick={(e) => onPause(job.id, e)}
                  className={`flex items-center gap-2 w-full px-4 py-2.5 text-sm text-left ${active ? "bg-white/10 text-white" : "text-slate-300"}`}
                >
                  <Pause className="w-4 h-4" /> Pause
                </button>
              )}
            </Menu.Item>
          )}
          {canResume && (
            <Menu.Item>
              {({ active }) => (
                <button
                  onClick={(e) => onResume(job.id, e)}
                  className={`flex items-center gap-2 w-full px-4 py-2.5 text-sm text-left ${active ? "bg-white/10 text-white" : "text-slate-300"}`}
                >
                  <Play className="w-4 h-4" /> Resume
                </button>
              )}
            </Menu.Item>
          )}
          {canCancel && (
            <Menu.Item>
              {({ active }) => (
                <button
                  onClick={(e) => onCancel(job.id, e)}
                  className={`flex items-center gap-2 w-full px-4 py-2.5 text-sm text-left ${active ? "bg-white/10 text-amber-300" : "text-amber-400"}`}
                >
                  <XCircle className="w-4 h-4" /> Cancel
                </button>
              )}
            </Menu.Item>
          )}
          <Menu.Item>
            {({ active }) => (
              <button
                onClick={(e) => onDelete(job.id, e)}
                className={`flex items-center gap-2 w-full px-4 py-2.5 text-sm text-left border-t border-[#2d2d4e] ${active ? "bg-red-500/20 text-red-300" : "text-red-400"}`}
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            )}
          </Menu.Item>
        </Menu.Items>
      </Transition>
    </Menu>
  );
}
