import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  CloudCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Radio,
  Search,
  Settings,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", shortLabel: "Dashboard", icon: LayoutDashboard },
  { to: "/monitors", label: "Monitors", shortLabel: "Monitors", icon: Activity },
  { to: "/incidents", label: "Incidents", shortLabel: "Incidents", icon: AlertTriangle },
  { to: "/status-pages", label: "Status Pages", shortLabel: "Status", icon: CloudCheck },
  { to: "/settings", label: "Settings", shortLabel: "Settings", icon: Settings },
];

export default function AppLayout({
  children,
  searchValue = "",
  onSearchChange,
  onSearchSubmit,
  systemHealth = "operational",
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const displayName =
    user?.name || user?.email?.split("@")[0] || "Operator";
  const initial = displayName.charAt(0).toUpperCase();

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const handleSearchFormSubmit = (e) => {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit(searchValue);
    } else if (searchValue.trim()) {
      navigate(`/monitors?search=${encodeURIComponent(searchValue.trim())}`);
    }
  };

  const healthBadge =
    systemHealth === "down"
      ? {
          bg: "bg-[#FEE2E2]",
          text: "text-[#B91C1C]",
          dot: "bg-[#DC2626]",
          label: "Service Outage Detected",
        }
      : systemHealth === "degraded"
        ? {
            bg: "bg-[#FEF3C7]",
            text: "text-[#B45309]",
            dot: "bg-[#D97706]",
            label: "Partial Degradation",
          }
        : {
            bg: "bg-[#DCFCE7]",
            text: "text-[#15803D]",
            dot: "bg-[#16A34A]",
            label: "All Systems Operational",
          };

  return (
    <div className="min-h-screen bg-[#f8f9ff] text-[#0b1c30]">
      {/* Mobile drawer backdrop */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 md:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Left Sidebar (Desktop 260px, Tablet 72px icon rail, Mobile slide-out drawer) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col justify-between bg-[#0F172A] text-slate-200 transition-transform duration-200 md:w-[72px] md:translate-x-0 lg:w-[260px] ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Brand */}
          <div className="flex h-16 items-center justify-between px-4 lg:px-6">
            <Link
              to="/dashboard"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-3"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
                <Radio size={18} />
              </div>
              <span className="text-base font-semibold tracking-tight text-white md:hidden lg:inline">
                PingWatch
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white md:hidden"
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>

          {/* Nav items */}
          <nav className="mt-2 flex flex-col gap-1 px-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors md:justify-center lg:justify-start ${
                      isActive
                        ? "bg-[#4F46E5] font-semibold text-white"
                        : "text-slate-400 hover:bg-slate-800 hover:text-white"
                    }`
                  }
                  title={item.label}
                >
                  <Icon size={18} className="shrink-0" />
                  <span className="md:hidden lg:inline">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* User footer */}
        <div className="p-3">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-800/70 p-2.5 md:justify-center lg:justify-between">
            <Link
              to="/settings"
              onClick={() => setDrawerOpen(false)}
              className="flex min-w-0 items-center gap-2.5 hover:opacity-90"
              title="Open Profile & Settings"
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={displayName}
                  className="h-8 w-8 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#4F46E5] text-xs font-semibold text-white">
                  {initial}
                </div>
              )}
              <div className="min-w-0 md:hidden lg:block">
                <p className="truncate text-xs font-semibold text-white">
                  {displayName}
                </p>
                <p className="truncate text-[11px] text-slate-400">
                  {user?.email || "Workspace"}
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Logout"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-700 hover:text-white disabled:opacity-50 md:hidden lg:inline-flex"
              aria-label="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-2 hidden w-full items-center justify-center rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white md:flex lg:hidden"
            title="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col pb-20 md:pl-[72px] md:pb-0 lg:pl-[260px]">
        {/* Mobile Top Bar (<768px) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-[#0F172A] px-4 text-white md:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <Link to="/dashboard" className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#4F46E5]">
                <Radio size={15} />
              </span>
              <span className="text-sm font-semibold">PingWatch</span>
            </Link>
          </div>
          <Link
            to="/monitors/new"
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#4F46E5] px-3 text-xs font-medium text-white hover:bg-[#4338CA]"
          >
            <Plus size={14} />
            Add
          </Link>
        </header>

        {/* Desktop & Tablet Sticky Header */}
        <header className="sticky top-0 z-30 hidden h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/85 px-6 backdrop-blur-xl md:flex lg:px-8">
          <form
            onSubmit={handleSearchFormSubmit}
            className="relative w-full max-w-md"
          >
            <Search
              size={16}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search monitors, URLs..."
              className="h-10 w-full rounded-lg border border-slate-200 bg-[#f8f9ff] pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:outline-none"
            />
          </form>

          <div className="flex shrink-0 items-center gap-3">
            <div
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${healthBadge.bg} ${healthBadge.text}`}
            >
              <span className="relative flex h-2 w-2">
                {systemHealth === "operational" && (
                  <span
                    className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${healthBadge.dot}`}
                  />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${healthBadge.dot}`}
                />
              </span>
              <span>{healthBadge.label}</span>
            </div>

            <Link
              to="/monitors/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 text-xs font-medium text-white transition-colors hover:bg-[#4338CA]"
            >
              <Plus size={15} />
              New Monitor
            </Link>

            <Link
              to="/settings"
              className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#4F46E5] text-xs font-semibold text-white hover:ring-2 hover:ring-indigo-300"
              title={`${displayName} — Profile & Settings`}
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                initial
              )}
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white py-1.5 md:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium ${
                  isActive ? "text-[#4F46E5]" : "text-slate-500"
                }`
              }
            >
              <Icon size={18} />
              <span>{item.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
