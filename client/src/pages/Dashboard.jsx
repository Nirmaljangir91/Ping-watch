import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  LayoutGrid,
  List,
  MoreHorizontal,
  PauseCircle,
  Play,
  PlusCircle,
  RefreshCw,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import StatusBadge from "../components/StatusBadge";
import HeartbeatStrip from "../components/HeartbeatStrip";
import ConfirmModal from "../components/ConfirmModal";
import {
  deleteMonitor,
  fetchMonitors,
  pauseMonitor,
  resumeMonitor,
  triggerMonitorCheck,
} from "../api/monitors.api";
import { fetchIncidents } from "../api/incidents.api";
import {
  exportRowsToCsv,
  formatDuration,
  formatRelativeTime,
  formatUptime,
} from "../utils/format";

export default function Dashboard() {
  const navigate = useNavigate();

  const [monitors, setMonitors] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    up: 0,
    down: 0,
    degraded: 0,
    paused: 0,
    pending: 0,
    avgResponseMs: null,
    uptime24h: null,
    uptime30d: null,
  });
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("grid");
  const [dismissedBannerId, setDismissedBannerId] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [busyMonitorId, setBusyMonitorId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [monRes, incRes] = await Promise.all([
        fetchMonitors(),
        fetchIncidents({ days: 7 }),
      ]);
      setMonitors(monRes.monitors || []);
      setSummary(monRes.summary || {});
      setIncidents(incRes.incidents || []);
      setError("");
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load telemetry data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData({ silent: true });
    const timer = setInterval(() => loadData({ silent: true }), 15000);
    return () => clearInterval(timer);
  }, [loadData]);

  const activeIncident = useMemo(
    () => incidents.find((i) => i.status === "ongoing" && i._id !== dismissedBannerId),
    [incidents, dismissedBannerId]
  );

  const systemHealth = useMemo(() => {
    if ((summary.down || 0) > 0) return "down";
    if ((summary.degraded || 0) > 0) return "degraded";
    return "operational";
  }, [summary]);

  const filteredMonitors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monitors.filter((m) => {
      if (statusFilter === "paused" && !m.isPaused) return false;
      if (
        statusFilter !== "all" &&
        statusFilter !== "paused" &&
        (m.isPaused || m.status !== statusFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        m.name?.toLowerCase().includes(q) || m.url?.toLowerCase().includes(q)
      );
    });
  }, [monitors, statusFilter, searchQuery]);

  const healthyPct = useMemo(() => {
    if (!summary.total) return "—";
    return `${(((summary.up || 0) / summary.total) * 100).toFixed(1)}% operational`;
  }, [summary]);

  const handleTogglePause = async (monitor) => {
    setBusyMonitorId(monitor._id);
    setOpenMenuId(null);
    try {
      if (monitor.isPaused) {
        await resumeMonitor(monitor._id);
        toast.success(`Resumed ${monitor.name}`);
      } else {
        await pauseMonitor(monitor._id);
        toast.success(`Paused ${monitor.name}`);
      }
      await loadData({ silent: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed.");
    } finally {
      setBusyMonitorId(null);
    }
  };

  const handleRunCheck = async (monitor) => {
    setBusyMonitorId(monitor._id);
    setOpenMenuId(null);
    try {
      const outcome = await triggerMonitorCheck(monitor._id);
      if (outcome?.result?.ok) {
        toast.success(`${monitor.name}: OK (${outcome.result.responseMs}ms)`);
      } else {
        toast.error(
          `${monitor.name}: ${outcome?.result?.error || "Check failed"}`
        );
      }
      await loadData({ silent: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "Probe failed.");
    } finally {
      setBusyMonitorId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteMonitor(deleteTarget._id);
      toast.success(`Deleted ${deleteTarget.name}`);
      setDeleteTarget(null);
      await loadData({ silent: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete monitor.");
    } finally {
      setDeleting(false);
    }
  };

  const handleExportIncidentsCsv = () => {
    exportRowsToCsv(
      "pingwatch-incidents-7d.csv",
      ["Monitor", "URL", "Reason", "Started At", "Duration", "Status"],
      incidents.map((inc) => [
        inc.monitor?.name || "Deleted Monitor",
        inc.monitor?.url || "",
        inc.reason || "Check failed",
        inc.startedAt ? new Date(inc.startedAt).toISOString() : "",
        formatDuration(inc.startedAt, inc.resolvedAt),
        inc.status,
      ])
    );
  };

  return (
    <AppLayout
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      systemHealth={systemHealth}
    >
      <div className="space-y-6">
        {/* Page Header */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                System Telemetry
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-[#4F46E5]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#4F46E5]" />
                Live Ingestion
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {lastUpdated
                ? `Telemetric pulse updated ${formatRelativeTime(lastUpdated)}`
                : "Connecting to PingWatch probe worker..."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => loadData({ silent: true })}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              title="Refresh telemetry"
            >
              <RefreshCw size={14} />
              Refresh
            </button>
            <button
              type="button"
              disabled
              title="Post-launch: Per-monitor thresholds are configured inside each monitor's settings."
              className="hidden h-10 cursor-not-allowed items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-400 sm:inline-flex"
            >
              <SlidersHorizontal size={14} />
              Configure Thresholds
            </button>
            <Link
              to="/monitors/new"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#4F46E5] px-4 text-sm font-medium text-white transition-colors hover:bg-[#4338CA]"
            >
              <PlusCircle size={16} />
              Add Monitor
            </Link>
          </div>
        </section>

        {/* Critical Breach Alert Banner */}
        {activeIncident && (
          <section className="flex flex-col justify-between gap-4 rounded-xl border border-red-200 bg-red-50/90 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEE2E2] text-[#DC2626]">
                <AlertTriangle size={18} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#B91C1C]">
                  Critical Breach
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {activeIncident.monitor?.name || "Monitor"} —{" "}
                  {activeIncident.reason || "Endpoint unreachable"}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Incident triggered {formatRelativeTime(activeIncident.startedAt)}.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <Link
                to={
                  activeIncident.monitor?._id
                    ? `/monitors/${activeIncident.monitor._id}`
                    : "/incidents"
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#DC2626] px-3.5 text-xs font-medium text-white transition-colors hover:bg-red-700"
              >
                Investigate Incident
              </Link>
              <button
                type="button"
                onClick={() => setDismissedBannerId(activeIncident._id)}
                className="rounded-lg p-1.5 text-red-700 hover:bg-red-100"
                aria-label="Dismiss banner"
              >
                <X size={16} />
              </button>
            </div>
          </section>
        )}

        {/* Error banner */}
        {error && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#B91C1C]">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => loadData()}
              className="text-xs font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* 4 KPI Summary Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Total Fleet</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-[#4F46E5]">
                <Server size={16} />
              </span>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {loading ? "—" : summary.total || 0}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              {summary.paused ? `${summary.paused} paused` : "All active endpoints"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Healthy Monitored
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#16A34A]">
                <CheckCircle2 size={16} />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-3xl font-semibold tracking-tight text-slate-900">
                {loading ? "—" : summary.up || 0}
              </span>
              <span className="text-sm text-slate-400">
                / {summary.total || 0}
              </span>
            </div>
            <p className="mt-1.5 text-xs font-medium text-[#15803D]">
              {healthyPct}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Degraded &amp; Down
              </span>
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  (summary.down || 0) + (summary.degraded || 0) > 0
                    ? "bg-[#FEE2E2] text-[#DC2626]"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                <AlertTriangle size={16} />
              </span>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {loading ? "—" : (summary.down || 0) + (summary.degraded || 0)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              {(summary.down || 0) > 0
                ? `${summary.down} down, ${summary.degraded || 0} degraded`
                : "No critical outages"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                30d Fleet Reliability
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#16A34A]">
                <ShieldCheck size={16} />
              </span>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {loading ? "—" : formatUptime(summary.uptime30d ?? summary.uptime24h)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
              Avg latency:{" "}
              {summary.avgResponseMs != null ? `${summary.avgResponseMs}ms` : "—"}
            </p>
          </div>
        </section>

        {/* Fleet Filter Bar */}
        <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: "all", label: `All (${summary.total || 0})` },
              { key: "up", label: `Up (${summary.up || 0})` },
              { key: "down", label: `Down (${summary.down || 0})` },
              { key: "paused", label: `Paused (${summary.paused || 0})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`h-9 rounded-lg px-3.5 text-xs font-medium transition-colors tabular-nums ${
                  statusFilter === tab.key
                    ? "bg-[#4F46E5] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`rounded-md p-1.5 transition-colors ${
                  viewMode === "grid"
                    ? "bg-indigo-50 text-[#4F46E5]"
                    : "text-slate-400 hover:text-slate-600"
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`rounded-md p-1.5 transition-colors ${
                  viewMode === "list"
                    ? "bg-indigo-50 text-[#4F46E5]"
                    : "text-slate-400 hover:text-slate-600"
                }`}
                aria-label="List view"
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </section>

        {/* Monitors Grid / List / Empty State */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : monitors.length === 0 ? (
          <section className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
              <Activity size={24} />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              No monitors configured yet
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-500">
              Add your first HTTP(S) endpoint to start automated uptime checks,
              latency tracking, and instant outage alerts.
            </p>
            <Link
              to="/monitors/new"
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-[#4F46E5] px-5 text-sm font-medium text-white hover:bg-[#4338CA]"
            >
              <PlusCircle size={16} />
              Add Your First Monitor
            </Link>
          </section>
        ) : filteredMonitors.length === 0 ? (
          <section className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              No monitors match your current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setSearchQuery("");
              }}
              className="mt-2 text-xs font-semibold text-[#4F46E5] hover:underline"
            >
              Reset filters
            </button>
          </section>
        ) : (
          <section
            className={
              viewMode === "grid"
                ? "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
                : "space-y-3"
            }
          >
            {filteredMonitors.map((monitor) => {
              const isBusy = busyMonitorId === monitor._id;
              return (
                <div
                  key={monitor._id}
                  className="relative rounded-xl border border-slate-200 bg-white p-5 transition-all hover:border-slate-300 hover:shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`/monitors/${monitor._id}`}
                        className="block truncate text-base font-semibold text-slate-900 hover:text-[#4F46E5]"
                      >
                        {monitor.name}
                      </Link>
                      <p className="mt-0.5 truncate font-mono text-xs text-slate-500">
                        {monitor.url}
                      </p>
                    </div>
                    <StatusBadge
                      status={monitor.status}
                      isPaused={monitor.isPaused}
                    />
                  </div>

                  {/* 24h Heartbeat Strip */}
                  <div className="mt-4">
                    <HeartbeatStrip
                      checks={monitor.recentChecks}
                      isPaused={monitor.isPaused}
                      compact
                    />
                  </div>

                  {/* Metrics Row */}
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        Uptime 24h
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                        {monitor.isPaused ? "—" : formatUptime(monitor.uptime24h)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        {monitor.status === "down" ? "Failure" : "Avg Latency"}
                      </p>
                      <p
                        className={`mt-0.5 truncate text-sm font-semibold tabular-nums ${
                          monitor.status === "down" && !monitor.isPaused
                            ? "text-[#DC2626]"
                            : "text-slate-900"
                        }`}
                      >
                        {monitor.isPaused
                          ? "Paused"
                          : monitor.status === "down"
                            ? monitor.lastError ||
                              (monitor.lastStatusCode
                                ? `HTTP ${monitor.lastStatusCode}`
                                : "Failing")
                            : monitor.lastResponseMs != null
                              ? `${monitor.lastResponseMs}ms`
                              : "Pending"}
                      </p>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span>Checked {formatRelativeTime(monitor.lastCheckedAt)}</span>

                    <div className="relative flex items-center gap-2">
                      {monitor.status === "down" && !monitor.isPaused && (
                        <button
                          type="button"
                          onClick={() => navigate(`/monitors/${monitor._id}`)}
                          className="rounded-md bg-red-50 px-2.5 py-1 text-xs font-semibold text-[#DC2626] hover:bg-red-100"
                        >
                          Investigate
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          setOpenMenuId(
                            openMenuId === monitor._id ? null : monitor._id
                          )
                        }
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                        aria-label="Monitor actions"
                      >
                        <MoreHorizontal size={18} />
                      </button>

                      {openMenuId === monitor._id && (
                        <div className="absolute right-0 bottom-8 z-20 w-44 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
                          <button
                            type="button"
                            onClick={() => handleRunCheck(monitor)}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <RefreshCw size={14} />
                            Run Check Now
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTogglePause(monitor)}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            {monitor.isPaused ? (
                              <>
                                <Play size={14} />
                                Resume Monitor
                              </>
                            ) : (
                              <>
                                <PauseCircle size={14} />
                                Pause Monitor
                              </>
                            )}
                          </button>
                          <Link
                            to={`/monitors/${monitor._id}/edit`}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Edit Configuration
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setDeleteTarget(monitor);
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#DC2626] hover:bg-red-50"
                          >
                            <Trash2 size={14} />
                            Delete Monitor
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Recent Incidents + Worker Status Row */}
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white xl:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Recent Incidents Log
                </h2>
                <p className="text-xs text-slate-500">Past 7 days</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={incidents.length === 0}
                  onClick={handleExportIncidentsCsv}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Download size={13} />
                  Download CSV Audit
                </button>
                <Link
                  to="/incidents"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:underline"
                >
                  View Archives
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            {incidents.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No incidents recorded in the last 7 days.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Monitor</th>
                      <th className="px-4 py-3">Failure Reason</th>
                      <th className="px-4 py-3">Started</th>
                      <th className="px-4 py-3">Duration</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {incidents.slice(0, 5).map((inc) => (
                      <tr
                        key={inc._id}
                        className="transition-colors hover:bg-[#EEF2FF]/40"
                      >
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {inc.monitor?._id ? (
                            <Link
                              to={`/monitors/${inc.monitor._id}`}
                              className="hover:text-[#4F46E5]"
                            >
                              {inc.monitor.name}
                            </Link>
                          ) : (
                            "Monitor"
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {inc.reason || "Endpoint failure"}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                          {formatRelativeTime(inc.startedAt)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                          {formatDuration(inc.startedAt, inc.resolvedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              inc.status === "resolved"
                                ? "bg-[#DCFCE7] text-[#15803D]"
                                : inc.status === "acknowledged"
                                  ? "bg-[#FEF3C7] text-[#B45309]"
                                  : "bg-[#FEE2E2] text-[#B91C1C]"
                            }`}
                          >
                            {inc.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Probing Worker Info Card (Multi-region is Post-launch) */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Probing Nodes
              </h2>
              <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
                1 Active
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Primary synthetic worker active on 15s polling cadence.
            </p>

            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2.5">
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    Primary Node (Local Worker)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    HTTP(S) + SSRF Guard
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#16A34A] tabular-nums">
                  {summary.avgResponseMs != null
                    ? `${summary.avgResponseMs}ms avg`
                    : "Active"}
                </span>
              </div>

              <div className="rounded-lg border border-dashed border-slate-200 px-3 py-2.5 text-xs text-slate-400">
                Multi-region edge nodes (US-East, EU-Central, AP-Southeast) —
                Post-launch
              </div>
            </div>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Monitor?"
        description={`Are you sure you want to delete "${deleteTarget?.name || ""}"? All historical check logs and incident records for this monitor will be permanently removed.`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
