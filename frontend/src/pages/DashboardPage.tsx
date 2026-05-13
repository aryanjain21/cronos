import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jobsApi } from "../services/api";
import type { Job, JobStatistics } from "../types";
import {
  Briefcase,
  CheckCircle2,
  Clock,
  XCircle,
  Play,
  AlertTriangle,
  Plus,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import { formatIstDateTime } from "../lib/dateTime";

const CHART_COLORS = ["#7c3aed", "#2563eb", "#059669", "#dc2626", "#d97706"];

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
  bg: string;
}

function StatCard({ label, value, icon: Icon, color, bg }: StatCardProps) {
  return (
    <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl p-5 flex items-center gap-4 hover:border-[#2d2d4e] transition-colors">
      <div
        className={`flex items-center justify-center w-12 h-12 rounded-xl ${bg} flex-shrink-0`}
      >
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
      <div>
        <p className="text-slate-400 text-sm">{label}</p>
        <p className="text-2xl font-bold text-white mt-0.5">
          {value.toLocaleString()}
        </p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<JobStatistics | null>(null);
  const [recentJobs, setRecentJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [statsData, jobsData] = await Promise.all([
        jobsApi.getStatistics(),
        jobsApi.getAll(0, 5),
      ]);
      setStats(statsData);
      setRecentJobs(jobsData.content);
    } catch {
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const pieData = stats
    ? [
        { name: "Scheduled", value: stats.scheduledJobs },
        { name: "Running", value: stats.runningJobs },
        { name: "Completed", value: stats.completedJobs },
        { name: "Failed", value: stats.failedJobs },
      ].filter((d) => d.value > 0)
    : [];

  // Build a simple trend chart from recent jobs execution counts
  const trendData = recentJobs
    .slice()
    .reverse()
    .map((j) => ({
      name: j.name.substring(0, 10),
      success: j.successfulExecutions ?? 0,
      failed: j.failedExecutions ?? 0,
      total: j.totalExecutions ?? 0,
    }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Good {getGreeting()}, {user?.username} 👋
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Here's what's happening with your jobs today.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1a1a2e] border border-[#2d2d4e] text-slate-300 hover:text-white hover:border-[#4c4c7a] transition-all text-sm"
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
          <button
            onClick={() => navigate("/jobs")}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-medium text-sm shadow-lg shadow-violet-500/25 transition-all"
          >
            <Plus className="w-4 h-4" />
            New Job
          </button>
        </div>
      </div>

      {/* Stats grid */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard
            label="Total Jobs"
            value={stats.totalJobs}
            icon={Briefcase}
            color="text-violet-400"
            bg="bg-violet-500/10"
          />
          <StatCard
            label="Scheduled"
            value={stats.scheduledJobs}
            icon={Clock}
            color="text-blue-400"
            bg="bg-blue-500/10"
          />
          <StatCard
            label="Running"
            value={stats.runningJobs}
            icon={Play}
            color="text-emerald-400"
            bg="bg-emerald-500/10"
          />
          <StatCard
            label="Completed"
            value={stats.completedJobs}
            icon={CheckCircle2}
            color="text-teal-400"
            bg="bg-teal-500/10"
          />
          <StatCard
            label="Failed"
            value={stats.failedJobs}
            icon={XCircle}
            color="text-red-400"
            bg="bg-red-500/10"
          />
        </div>
      )}

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend area chart */}
        <div className="lg:col-span-2 bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-violet-400" />
            <h2 className="text-white font-semibold">Execution Overview</h2>
          </div>
          {trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="gSuccess" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gFailed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#dc2626" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e1e3a" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "#0f0f1a",
                    border: "1px solid #1e1e3a",
                    borderRadius: "12px",
                    color: "#e2e8f0",
                  }}
                  cursor={{ stroke: "#2d2d4e" }}
                />
                <Area
                  type="monotone"
                  dataKey="success"
                  stroke="#7c3aed"
                  fill="url(#gSuccess)"
                  strokeWidth={2}
                  name="Success"
                />
                <Area
                  type="monotone"
                  dataKey="failed"
                  stroke="#dc2626"
                  fill="url(#gFailed)"
                  strokeWidth={2}
                  name="Failed"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48 text-slate-500 text-sm">
              No execution data yet
            </div>
          )}
        </div>

        {/* Pie chart */}
        <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <h2 className="text-white font-semibold">Job Distribution</h2>
          </div>
          {pieData.length > 0 ? (
            <div className="flex flex-col items-center gap-4">
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((_, i) => (
                      <Cell
                        key={i}
                        fill={CHART_COLORS[i % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "#0f0f1a",
                      border: "1px solid #1e1e3a",
                      borderRadius: "12px",
                      color: "#e2e8f0",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-2 w-full text-xs">
                {pieData.map((d, i) => (
                  <div key={d.name} className="flex items-center gap-2">
                    <div
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ background: CHART_COLORS[i] }}
                    />
                    <span className="text-slate-400 truncate">{d.name}</span>
                    <span className="text-white font-medium ml-auto">
                      {d.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-48 text-slate-500 text-sm">
              No data yet
            </div>
          )}
        </div>
      </div>

      {/* Recent jobs */}
      <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e1e3a]">
          <h2 className="text-white font-semibold">Recent Jobs</h2>
          <button
            onClick={() => navigate("/jobs")}
            className="text-violet-400 hover:text-violet-300 text-sm font-medium transition-colors"
          >
            View all →
          </button>
        </div>
        {recentJobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Briefcase className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm">
              No jobs yet. Create your first job to get started.
            </p>
            <button
              onClick={() => navigate("/jobs")}
              className="mt-4 flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600/20 border border-violet-500/30 text-violet-300 hover:bg-violet-600/30 text-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              Create Job
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#1e1e3a]">
            {recentJobs.map((job) => (
              <div
                key={job.id}
                className="flex items-center gap-4 px-5 py-3.5 hover:bg-white/[0.02] cursor-pointer transition-colors"
                onClick={() => navigate(`/jobs/${job.id}`)}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">
                    {job.name}
                  </p>
                  <p className="text-slate-500 text-xs mt-0.5 truncate">
                    {job.jobType} · {job.frequency}
                  </p>
                </div>
                <StatusBadge status={job.status} />
                <div className="text-right text-xs text-slate-500 flex-shrink-0 hidden sm:block">
                  {job.nextExecutionTime
                    ? formatIstDateTime(job.nextExecutionTime, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: false,
                      })
                    : "—"}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}
