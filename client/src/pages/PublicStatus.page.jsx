import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Radio,
  ShieldCheck,
} from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import HeartbeatStrip from "../components/HeartbeatStrip";
import { fetchPublicStatusPage } from "../api/statusPages.api";
import {
  formatDuration,
  formatRelativeTime,
  formatUptime,
} from "../utils/format";

export default function PublicStatusPage() {
  const { slug } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const latencySeries = useMemo(() => {
    const monitors = data?.monitors || [];
    const points = [];
    for (const m of monitors) {
      for (const chk of m.recentChecks || []) {
        if (typeof chk.responseMs === "number") {
          points.push({
            ts: new Date(chk.checkedAt).getTime(),
            time: new Date(chk.checkedAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
            responseMs: chk.responseMs,
            service: m.name,
          });
        }
      }
    }
    return points.sort((a, b) => a.ts - b.ts).slice(-40);
  }, [data]);

  const avgSystemLatency = useMemo(() => {
    if (latencySeries.length === 0) return null;
    const sum = latencySeries.reduce((acc, p) => acc + p.responseMs, 0);
    return Math.round(sum / latencySeries.length);
  }, [latencySeries]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await fetchPublicStatusPage(slug);
        if (!mounted) return;
        setData(res);
        setNotFound(false);
      } catch {
        if (mounted) setNotFound(true);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    const timer = setInterval(load, 20000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [slug]);

  const bannerConfig =
    data?.overallStatus === "down"
      ? {
          bg: "bg-[#FEE2E2] border-red-200",
          text: "text-[#B91C1C]",
          title: "Service Outage Detected",
          icon: AlertTriangle,
        }
      : data?.overallStatus === "degraded"
        ? {
            bg: "bg-[#FEF3C7] border-amber-200",
            text: "text-[#B45309]",
            title: "Partial System Degradation",
            icon: AlertTriangle,
          }
        : {
            bg: "bg-[#DCFCE7] border-emerald-200",
            text: "text-[#15803D]",
            title: "All Systems Operational",
            icon: CheckCircle2,
          };

  const BannerIcon = bannerConfig.icon;

  return (
    <div className="min-h-screen bg-[#f8f9ff] text-[#0b1c30]">
      {/* Public Top Navigation */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
              <Radio size={17} />
            </div>
            <span className="text-sm font-semibold text-slate-900">
              PingWatch
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled
              title="Post-launch: Email & Webhook subscriptions"
              className="hidden cursor-not-allowed items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-400 sm:inline-flex"
            >
              <Bell size={13} />
              Subscribe to Updates
            </button>
            <Link
              to="/login"
              className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Login
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        {loading ? (
          <div className="space-y-4">
            <div className="h-24 animate-pulse rounded-xl bg-white" />
            <div className="h-64 animate-pulse rounded-xl bg-white" />
          </div>
        ) : notFound || !data ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
            <AlertTriangle size={32} className="mx-auto text-slate-400" />
            <h1 className="mt-4 text-xl font-semibold text-slate-900">
              Status Page Not Found
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              This status page either does not exist or is currently set to
              private.
            </p>
            <Link
              to="/"
              className="mt-5 inline-flex h-9 items-center rounded-lg bg-[#4F46E5] px-4 text-xs font-medium text-white"
            >
              Go to PingWatch
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Brand Title */}
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#4F46E5]">
                  <ShieldCheck size={13} />
                  Verified by PingWatch
                </div>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                  {data.title}
                </h1>
                {data.description && (
                  <p className="mt-1 text-sm text-slate-600">
                    {data.description}
                  </p>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Auto-refreshes every 20s
              </p>
            </section>

            {/* Overall Health Banner */}
            <section
              className={`flex flex-col justify-between gap-3 rounded-xl border p-5 sm:flex-row sm:items-center ${bannerConfig.bg}`}
            >
              <div className="flex items-center gap-3">
                <BannerIcon size={24} className={bannerConfig.text} />
                <div>
                  <h2 className={`text-lg font-semibold ${bannerConfig.text}`}>
                    {bannerConfig.title}
                  </h2>
                  <p className="text-xs text-slate-700">
                    Tracking {data.monitors?.length || 0} service endpoint
                    {data.monitors?.length === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
            </section>

            {/* Services List */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Monitored Services
                </h2>
                <span className="text-xs text-slate-500">
                  Last 24h availability
                </span>
              </div>

              {(!data.monitors || data.monitors.length === 0) ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No services attached to this status page yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.monitors.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-200 bg-white p-5"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2.5">
                            <h3 className="truncate text-base font-semibold text-slate-900">
                              {m.name}
                            </h3>
                            <StatusBadge
                              status={m.status}
                              isPaused={m.status === "paused"}
                            />
                          </div>
                          <p className="mt-0.5 truncate font-mono text-xs text-slate-400">
                            {m.url}
                          </p>
                        </div>

                        <div className="flex items-center gap-5 text-xs tabular-nums">
                          <div>
                            <span className="text-slate-400">24h Uptime: </span>
                            <span className="font-semibold text-slate-900">
                              {formatUptime(m.uptime24h)}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400">Latency: </span>
                            <span className="font-semibold text-slate-900">
                              {m.lastResponseMs != null
                                ? `${m.lastResponseMs}ms`
                                : "—"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4">
                        <HeartbeatStrip
                          checks={[...(m.recentChecks || [])].reverse()}
                          slots={30}
                          isPaused={m.status === "paused"}
                          compact
                        />
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                        <span>Recent checks</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} />
                          Checked {formatRelativeTime(m.lastCheckedAt)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* System Response Time Telemetry (Stitch Public Status) */}
            {latencySeries.length > 0 && (
              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Telemetry Benchmark
                    </p>
                    <h2 className="mt-0.5 text-base font-semibold text-slate-900">
                      System Response Time
                    </h2>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-semibold text-slate-900 tabular-nums">
                      {avgSystemLatency}
                    </span>
                    <span className="ml-1 text-xs text-slate-500">ms avg</span>
                  </div>
                </div>
                <div className="mt-4 h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={latencySeries}
                      margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="pubLat" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="time"
                        tick={{ fontSize: 11, fill: "#64748B" }}
                        axisLine={false}
                        tickLine={false}
                        minTickGap={30}
                      />
                      <YAxis
                        unit="ms"
                        tick={{ fontSize: 11, fill: "#64748B" }}
                        axisLine={false}
                        tickLine={false}
                        width={48}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "10px",
                          border: "1px solid #E2E8F0",
                          fontSize: "12px",
                        }}
                        formatter={(val, _name, item) => [
                          `${val} ms`,
                          item?.payload?.service || "Latency",
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="responseMs"
                        stroke="#4F46E5"
                        strokeWidth={2}
                        fill="url(#pubLat)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}

            {/* Recent Incidents */}
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Incident History
              </h2>

              {(!data.recentIncidents || data.recentIncidents.length === 0) ? (
                <p className="mt-3 text-sm text-slate-500">
                  No recent incidents reported.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {data.recentIncidents.map((inc) => (
                    <div key={inc.id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {inc.monitorName}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                              inc.status === "resolved"
                                ? "bg-[#DCFCE7] text-[#15803D]"
                                : "bg-[#FEE2E2] text-[#B91C1C]"
                            }`}
                          >
                            {inc.status}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 tabular-nums">
                          Duration: {formatDuration(inc.startedAt, inc.resolvedAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {inc.reason || "Service disruption detected"}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {new Date(inc.startedAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Footer */}
            <footer className="border-t border-slate-200 pt-6 text-center text-xs text-slate-400">
              Powered by PingWatch • Automated Uptime &amp; Incident Telemetry
            </footer>
          </div>
        )}
      </main>
    </div>
  );
}
