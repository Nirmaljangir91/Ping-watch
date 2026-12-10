import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import {
  acknowledgeIncident,
  fetchIncidents,
  resolveIncident,
} from "../api/incidents.api";
import { fetchMonitors } from "../api/monitors.api";
import {
  exportRowsToCsv,
  formatDuration,
  formatRelativeTime,
} from "../utils/format";

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    ongoing: 0,
    acknowledged: 0,
    resolved: 0,
  });
  const [monitors, setMonitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [statusFilter, setStatusFilter] = useState("all");
  const [monitorFilter, setMonitorFilter] = useState("all");
  const [daysFilter, setDaysFilter] = useState(30);
  const [searchQuery, setSearchQuery] = useState("");

  const loadIncidents = useCallback(async () => {
    try {
      const params = { days: daysFilter };
      if (monitorFilter !== "all") params.monitorId = monitorFilter;

      const [incData, monData] = await Promise.all([
        fetchIncidents(params),
        fetchMonitors(),
      ]);
      setIncidents(incData.incidents || []);
      setSummary(incData.summary || {});
      setMonitors(monData.monitors || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load incidents.");
    } finally {
      setLoading(false);
    }
  }, [daysFilter, monitorFilter]);

  useEffect(() => {
    loadIncidents();
    const timer = setInterval(loadIncidents, 15000);
    return () => clearInterval(timer);
  }, [loadIncidents]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return incidents.filter((inc) => {
      if (statusFilter !== "all" && inc.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inc.monitor?.name?.toLowerCase().includes(q) ||
        inc.reason?.toLowerCase().includes(q)
      );
    });
  }, [incidents, statusFilter, searchQuery]);

  const activeIncidents = useMemo(
    () =>
      filtered.filter(
        (inc) => inc.status === "ongoing" || inc.status === "acknowledged"
      ),
    [filtered]
  );

  const mttrLabel = useMemo(() => {
    const resolved = incidents.filter((i) => i.resolvedAt && i.startedAt);
    if (resolved.length === 0) return "—";
    const avgMs =
      resolved.reduce(
        (acc, i) =>
          acc + (new Date(i.resolvedAt).getTime() - new Date(i.startedAt).getTime()),
        0
      ) / resolved.length;
    const mins = Math.max(1, Math.round(avgMs / 60000));
    return mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
  }, [incidents]);

  const handleAcknowledge = async (id) => {
    setBusyId(id);
    try {
      await acknowledgeIncident(id);
      toast.success("Incident acknowledged");
      await loadIncidents();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to acknowledge.");
    } finally {
      setBusyId(null);
    }
  };

  const handleResolve = async (id) => {
    setBusyId(id);
    try {
      await resolveIncident(id);
      toast.success("Incident resolved");
      await loadIncidents();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to resolve.");
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      `pingwatch-incidents-${daysFilter}d.csv`,
      ["Monitor", "URL", "Root Cause", "Started At", "Resolved At", "Duration", "Status"],
      filtered.map((inc) => [
        inc.monitor?.name || "Monitor",
        inc.monitor?.url || "",
        inc.reason || "",
        inc.startedAt ? new Date(inc.startedAt).toISOString() : "",
        inc.resolvedAt ? new Date(inc.resolvedAt).toISOString() : "",
        formatDuration(inc.startedAt, inc.resolvedAt),
        inc.status,
      ])
    );
  };

  return (
    <AppLayout
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      systemHealth={(summary.ongoing || 0) > 0 ? "down" : "operational"}
    >
      <div className="space-y-6">
        {/* Header */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Incident Management • Telemetry &amp; Audit
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
              Incidents &amp; Outages
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadIncidents}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={14} />
              Refresh
            </button>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={handleExportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download size={14} />
              Export Log (CSV)
            </button>
          </div>
        </section>

        {/* Filters */}
        <section className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: "all", label: `All (${summary.total || 0})` },
              { key: "ongoing", label: `Ongoing (${summary.ongoing || 0})` },
              {
                key: "acknowledged",
                label: `Acknowledged (${summary.acknowledged || 0})`,
              },
              { key: "resolved", label: `Resolved (${summary.resolved || 0})` },
            ].map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors tabular-nums ${
                  statusFilter === pill.key
                    ? "bg-[#4F46E5] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={monitorFilter}
              onChange={(e) => setMonitorFilter(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#4F46E5] focus:outline-none"
            >
              <option value="all">All Monitors</option>
              {monitors.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name}
                </option>
              ))}
            </select>

            <select
              value={daysFilter}
              onChange={(e) => setDaysFilter(Number(e.target.value))}
              className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#4F46E5] focus:outline-none"
            >
              <option value={7}>Past 7 Days</option>
              <option value={30}>Past 30 Days</option>
              <option value={90}>Past 90 Days</option>
            </select>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#B91C1C]">
            {error}
          </div>
        )}

        {/* Active Incidents Spotlight */}
        {activeIncidents.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Active Incidents ({activeIncidents.length})
            </h2>
            {activeIncidents.map((inc) => {
              const isBusy = busyId === inc._id;
              return (
                <div
                  key={inc._id}
                  className="space-y-4 rounded-xl border border-red-200 border-l-4 border-l-[#DC2626] bg-white p-5"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
                          <AlertTriangle size={12} />
                          {inc.status === "acknowledged"
                            ? "Acknowledged"
                            : "Active Incident"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 tabular-nums">
                          <Clock size={13} />
                          Ongoing for{" "}
                          {formatDuration(inc.startedAt, inc.resolvedAt)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <h3 className="text-lg font-semibold text-slate-900">
                          {inc.monitor?.name || "Monitor"}
                        </h3>
                        {inc.monitor?.url && (
                          <Link
                            to={`/monitors/${inc.monitor._id}`}
                            className="inline-flex items-center gap-1 font-mono text-xs text-[#4F46E5] hover:underline"
                          >
                            {inc.monitor.url}
                            <ExternalLink size={12} />
                          </Link>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {inc.status === "ongoing" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAcknowledge(inc._id)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 text-xs font-semibold text-[#B45309] hover:bg-amber-100 disabled:opacity-50"
                        >
                          Acknowledge
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleResolve(inc._id)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 size={14} />
                        Resolve Incident
                      </button>
                    </div>
                  </div>

                  {/* Diagnostic Metrics Grid (Stitch Incidents) */}
                  <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#F8FAFC] p-3.5 text-xs sm:grid-cols-3">
                    <div>
                      <p className="text-[11px] font-medium text-slate-400">
                        Root Cause
                      </p>
                      <p className="mt-0.5 font-semibold text-slate-900">
                        {inc.reason || "Endpoint unreachable"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-slate-400">
                        Probing Node
                      </p>
                      <p className="mt-0.5 font-semibold text-slate-900">
                        Primary PingWatch Worker
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-slate-400">
                        Alert Dispatch
                      </p>
                      <p className="mt-0.5 font-semibold text-slate-900">
                        {inc.alertSent ? "Email alert dispatched" : "Logged in console"}
                      </p>
                    </div>
                  </div>

                  {/* Live Incident Execution Chronology */}
                  <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 text-xs sm:grid-cols-3">
                    <div className="flex items-start gap-2">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#DC2626]" />
                      <div>
                        <p className="font-semibold text-slate-800">
                          1. Outage Detected
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatRelativeTime(inc.startedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <span
                        className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                          inc.acknowledgedAt ? "bg-[#D97706]" : "bg-slate-300"
                        }`}
                      />
                      <div>
                        <p className="font-semibold text-slate-800">
                          2. Acknowledged
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {inc.acknowledgedAt
                            ? formatRelativeTime(inc.acknowledgedAt)
                            : "Pending acknowledgement"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#4F46E5]" />
                      <div>
                        <p className="font-semibold text-slate-800">
                          3. Current State
                        </p>
                        <p className="text-[11px] capitalize text-slate-500">
                          {inc.status} — awaiting recovery or resolution
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Incidents Archive */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Incident History
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Automated outage detections and manual resolutions over the last{" "}
              {daysFilter} days.
            </p>
          </div>

          {loading ? (
            <div className="space-y-2 p-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-lg bg-slate-100"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <CheckCircle2
                size={28}
                className="mx-auto text-[#16A34A]"
              />
              <p className="mt-3 text-base font-semibold text-slate-900">
                No incidents recorded
              </p>
              <p className="mt-1 text-sm text-slate-500">
                All monitors in this filter window operated without outages.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="h-10 border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4">Status</th>
                      <th className="px-4">Monitor</th>
                      <th className="px-4">Root Cause</th>
                      <th className="px-4">Detected At</th>
                      <th className="px-4">Duration</th>
                      <th className="px-4">Resolved At</th>
                      <th className="px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((inc) => (
                      <tr key={inc._id} className="hover:bg-[#EEF2FF]/40">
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
                        <td className="px-4 py-3">
                          {inc.monitor?._id ? (
                            <Link
                              to={`/monitors/${inc.monitor._id}`}
                              className="font-semibold text-slate-900 hover:text-[#4F46E5]"
                            >
                              {inc.monitor.name}
                            </Link>
                          ) : (
                            <span className="text-slate-500">Deleted Monitor</span>
                          )}
                          {inc.monitor?.url && (
                            <p className="truncate font-mono text-xs text-slate-400">
                              {inc.monitor.url}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          {inc.reason || "Check failure"}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                          {new Date(inc.startedAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-slate-800 tabular-nums">
                          {formatDuration(inc.startedAt, inc.resolvedAt)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                          {inc.resolvedAt
                            ? new Date(inc.resolvedAt).toLocaleString()
                            : "Ongoing"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {inc.status !== "resolved" ? (
                            <div className="flex justify-end gap-1.5">
                              {inc.status === "ongoing" && (
                                <button
                                  type="button"
                                  disabled={busyId === inc._id}
                                  onClick={() => handleAcknowledge(inc._id)}
                                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  Ack
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={busyId === inc._id}
                                onClick={() => handleResolve(inc._id)}
                                className="rounded-lg bg-[#16A34A] px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                              >
                                Resolve
                              </button>
                            </div>
                          ) : (
                            inc.monitor?._id && (
                              <Link
                                to={`/monitors/${inc.monitor._id}`}
                                className="text-xs font-semibold text-[#4F46E5] hover:underline"
                              >
                                View Monitor
                              </Link>
                            )
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="divide-y divide-slate-100 md:hidden">
                {filtered.map((inc) => (
                  <div key={inc._id} className="space-y-2 p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">
                        {inc.monitor?.name || "Monitor"}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          inc.status === "resolved"
                            ? "bg-[#DCFCE7] text-[#15803D]"
                            : inc.status === "acknowledged"
                              ? "bg-[#FEF3C7] text-[#B45309]"
                              : "bg-[#FEE2E2] text-[#B91C1C]"
                        }`}
                      >
                        {inc.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {inc.reason || "Check failure"}
                    </p>
                    <div className="flex justify-between text-xs text-slate-400 tabular-nums">
                      <span>Started {formatRelativeTime(inc.startedAt)}</span>
                      <span>
                        Duration: {formatDuration(inc.startedAt, inc.resolvedAt)}
                      </span>
                    </div>
                    {inc.status !== "resolved" && (
                      <div className="flex gap-2 pt-1">
                        {inc.status === "ongoing" && (
                          <button
                            type="button"
                            onClick={() => handleAcknowledge(inc._id)}
                            className="h-8 flex-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
                          >
                            Acknowledge
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleResolve(inc._id)}
                          className="h-8 flex-1 rounded-lg bg-[#16A34A] text-xs font-medium text-white"
                        >
                          Resolve
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Bottom Reliability Metrics Summary Card (Stitch Incidents) */}
        <section className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Incidents ({daysFilter}d)</p>
            <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
              {summary.total || 0}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Resolution Rate</p>
            <p className="mt-1 text-xl font-semibold text-[#16A34A] tabular-nums">
              {summary.total
                ? `${Math.round(((summary.resolved || 0) / summary.total) * 100)}%`
                : "100%"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Mean Time to Resolve (MTTR)</p>
            <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
              {mttrLabel}
            </p>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
