import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  CreditCard,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { fetchMonitors } from "../api/monitors.api";
import { fetchStatusPages } from "../api/statusPages.api";

const TABS = [
  { id: "general", label: "General & Profile", icon: UserIcon },
  { id: "notifications", label: "Notification Channels", icon: Bell },
  { id: "usage", label: "Workspace & Usage", icon: CreditCard },
  { id: "danger", label: "Danger Zone", icon: AlertTriangle },
];

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("general");
  const [monitorCount, setMonitorCount] = useState(0);
  const [statusPageCount, setStatusPageCount] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [monRes, spRes] = await Promise.all([
          fetchMonitors(),
          fetchStatusPages(),
        ]);
        if (!mounted) return;
        setMonitorCount(monRes.summary?.total || 0);
        setStatusPageCount(spRes.length || 0);
      } catch {
        // Keep 0 fallback
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <section>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            PingWatch / Workspace Settings
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Workspace Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View your operator profile, alerting channels, and workspace usage.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* Tab Nav */}
          <aside className="space-y-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                    active
                      ? "bg-[#4F46E5] text-white"
                      : "bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon size={15} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Content */}
          <div className="space-y-6 lg:col-span-3">
            {activeTab === "general" && (
              <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      User Profile &amp; Identity
                    </h2>
                    <p className="text-xs text-slate-500">
                      Authenticated workspace account details.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-[#4F46E5]">
                    <ShieldCheck size={13} />
                    {user?.role || "user"}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600">
                      Display Name
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={user?.name || ""}
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-sm text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">
                      Email Address
                    </label>
                    <input
                      type="email"
                      readOnly
                      value={user?.email || ""}
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-sm text-slate-800"
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-dashed border-slate-200 bg-[#F8FAFC] p-3.5 text-xs text-slate-500">
                  Profile editing, timezone preferences, and weekly summary
                  emails are marked Post-launch / pending approval.
                </div>
              </section>
            )}

            {activeTab === "notifications" && (
              <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    Notification Channels &amp; Escalations
                  </h2>
                  <p className="text-xs text-slate-500">
                    Routes triggered when a monitor breaches its failure
                    threshold.
                  </p>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#16A34A] text-white">
                      <Mail size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Email Dispatcher
                      </p>
                      <p className="text-xs text-slate-600">
                        {user?.email || "Account email"} (uses server SMTP config)
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#15803D]">
                    Configured
                  </span>
                </div>

                {[
                  { name: "Slack Workspace", desc: "Channel webhook notifications" },
                  { name: "PagerDuty Integration", desc: "On-call escalation policy" },
                  { name: "Discord & Generic Webhooks", desc: "Signed JSON payloads" },
                ].map((ch) => (
                  <div
                    key={ch.name}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 opacity-60"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-200 text-slate-500">
                        <Lock size={16} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-700">
                          {ch.name}
                        </p>
                        <p className="text-xs text-slate-500">{ch.desc}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      Post-launch
                    </span>
                  </div>
                ))}
              </section>
            )}

            {activeTab === "usage" && (
              <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    Workspace Usage
                  </h2>
                  <p className="text-xs text-slate-500">
                    Active resources in your PingWatch MVP workspace.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                    <p className="text-xs text-slate-500">
                      Active Heartbeat Monitors
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
                      {monitorCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                    <p className="text-xs text-slate-500">
                      Hosted Status Pages
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
                      {statusPageCount}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {activeTab === "danger" && (
              <section className="space-y-4 rounded-xl border border-red-200 bg-white p-6">
                <div className="border-b border-red-100 pb-4">
                  <h2 className="text-base font-semibold text-[#B91C1C]">
                    Session &amp; Danger Zone
                  </h2>
                  <p className="text-xs text-slate-500">
                    Manage active authentication sessions or destructive workspace
                    actions.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Sign out of this device
                    </p>
                    <p className="text-xs text-slate-500">
                      Revokes your active refresh token cookie.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={loggingOut}
                    onClick={handleLogout}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <LogOut size={14} />
                    {loggingOut ? "Signing out..." : "Sign Out"}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/50 p-4">
                  <div>
                    <p className="text-sm font-semibold text-[#B91C1C]">
                      Delete Account &amp; Telemetry
                    </p>
                    <p className="text-xs text-slate-600">
                      Permanently deletes your account, monitors, checks, and
                      status pages (requires `DELETE /api/me` approval).
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled
                    className="h-9 cursor-not-allowed rounded-lg border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-300"
                  >
                    Delete Account
                  </button>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
