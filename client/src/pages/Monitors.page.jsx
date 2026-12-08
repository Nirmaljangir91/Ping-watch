import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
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
} from "../api/monitors.api";
import {
  exportRowsToCsv,
  formatInterval,
  formatRelativeTime,
  formatUptime,
} from "../utils/format";

const PAGE_SIZE = 10;

export default function MonitorsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState(
    searchParams.get("search") || ""
  );
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [busyRowId, setBusyRowId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null); // single monitor or 'bulk'
  const [deleting, setDeleting] = useState(false);

  const loadMonitors = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const data = await fetchMonitors();
      setMonitors(data.monitors || []);
      setSummary(data.summary || {});
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load monitors.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMonitors({ silent: true });
    const timer = setInterval(() => loadMonitors({ silent: true }), 15000);
    return () => clearInterval(timer);
  }, [loadMonitors]);

  const allTags = useMemo(() => {
    const set = new Set();
    for (const m of monitors) {
      for (const t of m.tags || []) set.add(t);
    }
    return [...set].sort();
  }, [monitors]);

  const filtered = useMemo(() => {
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
      if (tagFilter !== "all" && !(m.tags || []).includes(tagFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        m.name?.toLowerCase().includes(q) || m.url?.toLowerCase().includes(q)
      );
    });
  }, [monitors, statusFilter, tagFilter, searchQuery]);

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setPage(1);
  };

  const handleStatusChange = (value) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleTagChange = (value) => {
    setTagFilter(value);
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const systemHealth = useMemo(() => {
    if ((summary.down || 0) > 0) return "down";
    if ((summary.degraded || 0) > 0) return "degraded";
    return "operational";
  }, [summary]);

  const allPageSelected =
    paginated.length > 0 &&
    paginated.every((m) => selectedIds.includes(m._id));

  const toggleSelectAll = () => {
    if (allPageSelected) {
      const pageIds = new Set(paginated.map((m) => m._id));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      const next = new Set(selectedIds);
      paginated.forEach((m) => next.add(m._id));
      setSelectedIds([...next]);
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleTogglePause = async (monitor) => {
    setBusyRowId(monitor._id);
    try {
      if (monitor.isPaused) {
        await resumeMonitor(monitor._id);
        toast.success(`Resumed ${monitor.name}`);
      } else {
        await pauseMonitor(monitor._id);
        toast.success(`Paused ${monitor.name}`);
      }
      await loadMonitors({ silent: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update monitor.");
    } finally {
      setBusyRowId(null);
    }
  };

  const handleBulkPauseResume = async (action) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const fn = action === "pause" ? pauseMonitor : resumeMonitor;
      await Promise.allSettled(selectedIds.map((id) => fn(id)));
      toast.success(
        action === "pause"
          ? `Paused ${selectedIds.length} monitor(s)`
          : `Resumed ${selectedIds.length} monitor(s)`
      );
      setSelectedIds([]);
      await loadMonitors({ silent: true });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget === "bulk") {
        await Promise.allSettled(selectedIds.map((id) => deleteMonitor(id)));
        toast.success(`Deleted ${selectedIds.length} monitor(s)`);
        setSelectedIds([]);
      } else {
        await deleteMonitor(deleteTarget._id);
        toast.success(`Deleted ${deleteTarget.name}`);
        setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget._id));
      }
      setDeleteTarget(null);
      await loadMonitors({ silent: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete monitor.");
    } finally {
      setDeleting(false);
    }
  };

  const handleExportFleet = () => {
    exportRowsToCsv(
      "pingwatch-monitors-fleet.csv",
      [
        "Name",
        "URL",
        "Status",
        "Paused",
        "24h Uptime (%)",
        "30d Uptime (%)",
        "Last Latency (ms)",
        "Interval (s)",
        "Last Checked",
      ],
      filtered.map((m) => [
        m.name,
        m.url,
        m.isPaused ? "paused" : m.status,
        m.isPaused ? "yes" : "no",
        m.uptime24h ?? "",
        m.uptime30d ?? "",
        m.lastResponseMs ?? "",
        m.intervalSec,
        m.lastCheckedAt ? new Date(m.lastCheckedAt).toISOString() : "",
      ])
    );
  };

  return (
    <AppLayout
      searchValue={searchQuery}
      onSearchChange={handleSearchChange}
      systemHealth={systemHealth}
    >
      <div className="space-y-6">
        {/* Page Header */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Monitors Fleet
              </h1>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
                {summary.total || 0} monitors
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Auto-refreshing every 15s • Primary HTTP(S) Probe Worker
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={handleExportFleet}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download size={14} />
              Export Fleet
            </button>
            <Link
              to="/monitors/new"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#4F46E5] px-4 text-sm font-medium text-white transition-colors hover:bg-[#4338CA]"
            >
              <Plus size={16} />
              New Monitor
            </Link>
          </div>
        </section>

        {/* Mini Metrics Strip */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <p className="text-xs text-slate-500">Global Uptime (24h)</p>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-xl font-semibold text-slate-900 tabular-nums">
                {formatUptime(summary.uptime24h)}
              </span>
              <CheckCircle2 size={18} className="text-[#16A34A]" />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <p className="text-xs text-slate-500">Mean Latency</p>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-xl font-semibold text-slate-900 tabular-nums">
                {summary.avgResponseMs != null ? `${summary.avgResponseMs} ms` : "—"}
              </span>
              <Activity size={18} className="text-[#4F46E5]" />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <p className="text-xs text-slate-500">Degraded / Unreachable</p>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-xl font-semibold text-slate-900 tabular-nums">
                {(summary.down || 0) + (summary.degraded || 0)} Endpoint
                {(summary.down || 0) + (summary.degraded || 0) === 1 ? "" : "s"}
              </span>
              <AlertTriangle
                size={18}
                className={
                  (summary.down || 0) > 0 ? "text-[#DC2626]" : "text-slate-400"
                }
              />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <p className="text-xs text-slate-500">Live Sync</p>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">
                15s Worker Poll
              </span>
              <button
                type="button"
                onClick={() => loadMonitors({ silent: true })}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                title="Refresh now"
              >
                <RefreshCw size={16} />
              </button>
            </div>
          </div>
        </section>

        {/* Filters & Bulk Toolbar */}
        <section className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: "all", label: `All (${summary.total || 0})` },
              { key: "up", label: `Up (${summary.up || 0})` },
              { key: "down", label: `Down (${summary.down || 0})` },
              { key: "paused", label: `Paused (${summary.paused || 0})` },
            ].map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => handleStatusChange(pill.key)}
                className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors tabular-nums ${
                  statusFilter === pill.key
                    ? "bg-[#4F46E5] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {pill.label}
              </button>
            ))}

            {allTags.length > 0 && (
              <div className="relative inline-flex items-center">
                <Tag
                  size={13}
                  className="pointer-events-none absolute left-2.5 text-slate-400"
                />
                <select
                  value={tagFilter}
                  onChange={(e) => handleTagChange(e.target.value)}
                  className="h-8 rounded-lg border border-slate-200 bg-white pr-3 pl-7 text-xs font-medium text-slate-700 focus:border-[#4F46E5] focus:outline-none"
                >
                  <option value="all">Tag: All Tags</option>
                  {allTags.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 sm:border-t-0 sm:pt-0">
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                Selected {selectedIds.length} of {filtered.length}
              </span>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkPauseResume("pause")}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Pause size={13} />
                Pause
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkPauseResume("resume")}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Play size={13} />
                Resume
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => setDeleteTarget("bulk")}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-medium text-[#DC2626] hover:bg-red-100 disabled:opacity-50"
              >
                <Trash2 size={13} />
                Delete
              </button>
            </div>
          )}
        </section>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#B91C1C]">
            {error}
          </div>
        )}

        {/* Loading / Empty / Table + Mobile Cards */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-16 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : paginated.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-base font-semibold text-slate-900">
              {monitors.length === 0
                ? "No monitors added yet"
                : "No monitors match your filters"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {monitors.length === 0
                ? "Create your first monitor to track uptime and response latency."
                : "Try clearing your search or status filter."}
            </p>
            {monitors.length === 0 ? (
              <Link
                to="/monitors/new"
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-[#4F46E5] px-4 text-sm font-medium text-white hover:bg-[#4338CA]"
              >
                <Plus size={16} />
                New Monitor
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setTagFilter("all");
                  setSearchQuery("");
                }}
                className="mt-3 text-xs font-semibold text-[#4F46E5] hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="h-10 border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="w-10 px-4">
                        <input
                          type="checkbox"
                          checked={allPageSelected}
                          onChange={toggleSelectAll}
                          className="h-4 w-4 rounded border-slate-300 accent-[#4F46E5]"
                          aria-label="Select all on page"
                        />
                      </th>
                      <th className="px-4">Status</th>
                      <th className="px-4">Monitor Name &amp; URL</th>
                      <th className="w-44 px-4">24h Heartbeat</th>
                      <th className="px-4">30d Uptime</th>
                      <th className="px-4">Avg Latency</th>
                      <th className="px-4">Interval</th>
                      <th className="px-4">Last Checked</th>
                      <th className="px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginated.map((monitor) => {
                      const isSelected = selectedIds.includes(monitor._id);
                      const isRowBusy = busyRowId === monitor._id;
                      return (
                        <tr
                          key={monitor._id}
                          className={`transition-colors hover:bg-[#EEF2FF]/40 ${
                            isSelected ? "bg-[#EEF2FF]/50" : ""
                          }`}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectOne(monitor._id)}
                              className="h-4 w-4 rounded border-slate-300 accent-[#4F46E5]"
                              aria-label={`Select ${monitor.name}`}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge
                              status={monitor.status}
                              isPaused={monitor.isPaused}
                            />
                          </td>
                          <td className="max-w-xs px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Link
                                to={`/monitors/${monitor._id}`}
                                className="truncate font-semibold text-slate-900 hover:text-[#4F46E5]"
                              >
                                {monitor.name}
                              </Link>
                              {(monitor.tags || []).slice(0, 2).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                            <p className="mt-0.5 truncate font-mono text-xs text-slate-500">
                              {monitor.url}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <HeartbeatStrip
                              checks={monitor.recentChecks}
                              isPaused={monitor.isPaused}
                              compact
                            />
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900 tabular-nums">
                            {formatUptime(monitor.uptime30d ?? monitor.uptime24h)}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {monitor.isPaused ? (
                              <span className="text-slate-400">—</span>
                            ) : monitor.status === "down" ? (
                              <span className="font-medium text-[#DC2626]">
                                {monitor.lastStatusCode
                                  ? `HTTP ${monitor.lastStatusCode}`
                                  : "Error"}
                              </span>
                            ) : monitor.lastResponseMs != null ? (
                              <span className="text-slate-800">
                                {monitor.lastResponseMs}ms
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                            {formatInterval(monitor.intervalSec)}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                            {formatRelativeTime(monitor.lastCheckedAt)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              {monitor.status === "down" && !monitor.isPaused && (
                                <button
                                  type="button"
                                  onClick={() => navigate(`/monitors/${monitor._id}`)}
                                  className="mr-1 rounded-md bg-red-50 px-2 py-1 text-[11px] font-semibold text-[#DC2626] hover:bg-red-100"
                                >
                                  Investigate
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => handleTogglePause(monitor)}
                                title={monitor.isPaused ? "Resume" : "Pause"}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40"
                              >
                                {monitor.isPaused ? (
                                  <Play size={15} />
                                ) : (
                                  <Pause size={15} />
                                )}
                              </button>
                              <Link
                                to={`/monitors/${monitor._id}/edit`}
                                title="Edit"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                              >
                                <Edit3 size={15} />
                              </Link>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(monitor)}
                                title="Delete"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-[#DC2626]"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {paginated.map((monitor) => (
                <div
                  key={monitor._id}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/monitors/${monitor._id}`}
                        className="block truncate text-sm font-semibold text-slate-900"
                      >
                        {monitor.name}
                      </Link>
                      <p className="truncate font-mono text-xs text-slate-500">
                        {monitor.url}
                      </p>
                    </div>
                    <StatusBadge
                      status={monitor.status}
                      isPaused={monitor.isPaused}
                    />
                  </div>

                  <div className="mt-3">
                    <HeartbeatStrip
                      checks={monitor.recentChecks}
                      isPaused={monitor.isPaused}
                      compact
                    />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <span className="text-slate-400">30d Uptime: </span>
                      <span className="font-semibold text-slate-800 tabular-nums">
                        {formatUptime(monitor.uptime30d ?? monitor.uptime24h)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Latency: </span>
                      <span className="font-semibold text-slate-800 tabular-nums">
                        {monitor.lastResponseMs != null
                          ? `${monitor.lastResponseMs}ms`
                          : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Interval: </span>
                      <span className="font-medium text-slate-700">
                        {formatInterval(monitor.intervalSec)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Checked: </span>
                      <span className="font-medium text-slate-700">
                        {formatRelativeTime(monitor.lastCheckedAt)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => handleTogglePause(monitor)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700"
                    >
                      {monitor.isPaused ? <Play size={13} /> : <Pause size={13} />}
                      {monitor.isPaused ? "Resume" : "Pause"}
                    </button>
                    <Link
                      to={`/monitors/${monitor._id}/edit`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700"
                    >
                      <Edit3 size={13} />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(monitor)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-medium text-[#DC2626]"
                    >
                      <Trash2 size={13} />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="tabular-nums">
                  Showing {(page - 1) * PAGE_SIZE + 1}–
                  {Math.min(page * PAGE_SIZE, filtered.length)} of{" "}
                  {filtered.length} monitors
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40"
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40"
                    aria-label="Next page"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={
          deleteTarget === "bulk"
            ? `Delete ${selectedIds.length} Monitor(s)?`
            : "Delete Monitor?"
        }
        description={
          deleteTarget === "bulk"
            ? `Are you sure you want to permanently delete the ${selectedIds.length} selected monitors and all their historical logs?`
            : `Are you sure you want to delete "${deleteTarget?.name || ""}"? All historical uptime logs and incident alerts will be permanently removed.`
        }
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
