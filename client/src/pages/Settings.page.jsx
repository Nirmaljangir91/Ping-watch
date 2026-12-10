import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { z } from "zod";
import {
  AlertTriangle,
  Bell,
  Camera,
  CheckCircle2,
  CreditCard,
  Globe,
  Lock,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  Sliders,
  Trash2,
  Upload,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import ConfirmModal from "../components/ConfirmModal";
import { useAuth } from "../context/AuthContext";
import { fetchMonitors } from "../api/monitors.api";
import { fetchStatusPages } from "../api/statusPages.api";

const TABS = [
  { id: "all", label: "General & Profile", icon: Sliders },
  { id: "notifications", label: "Notification Channels", icon: Bell },
  { id: "usage", label: "Workspace & Usage", icon: CreditCard },
  { id: "danger", label: "Danger Zone", icon: AlertTriangle },
];

const TIMEZONES = [
  { value: "America/New_York", label: "(UTC-05:00) Eastern Time (US & Canada)" },
  { value: "UTC", label: "(UTC+00:00) UTC Standard Time" },
  { value: "Asia/Kolkata", label: "(UTC+05:30) India Standard Time (IST)" },
  { value: "Europe/London", label: "(UTC+00:00) London, Dublin, Lisbon" },
  { value: "Europe/Berlin", label: "(UTC+01:00) Berlin, Paris, Amsterdam" },
  { value: "America/Los_Angeles", label: "(UTC-08:00) Pacific Time (US & Canada)" },
  { value: "Asia/Tokyo", label: "(UTC+09:00) Tokyo, Seoul" },
];

const DATE_FORMATS = [
  { value: "YYYY-MM-DD", label: "YYYY-MM-DD (24-hour)" },
  { value: "MM/DD/YYYY", label: "MM/DD/YYYY (12-hour AM/PM)" },
  { value: "DD/MM/YYYY", label: "DD/MM/YYYY (24-hour)" },
];

const LANGUAGES = [
  { value: "en-US", label: "English (United States)" },
  { value: "de-DE", label: "German (Deutsch)" },
  { value: "ja-JP", label: "Japanese (日本語)" },
  { value: "fr-FR", label: "French (Français)" },
];

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name must be at most 80 characters"),
  timezone: z.string().trim().min(2).max(80),
  dateFormat: z.enum(["YYYY-MM-DD", "MM/DD/YYYY", "DD/MM/YYYY"]),
  language: z.enum(["en-US", "de-DE", "ja-JP", "fr-FR"]),
});

function resizeImageFileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function SettingsPage() {
  const { user, logout, updateProfile, deleteAccount } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState("all");
  const [nameInput, setNameInput] = useState(user?.name || "");
  const [avatarInput, setAvatarInput] = useState(user?.avatar || null);
  const [timezoneInput, setTimezoneInput] = useState(
    user?.timezone || "America/New_York"
  );
  const [dateFormatInput, setDateFormatInput] = useState(
    user?.dateFormat || "YYYY-MM-DD"
  );
  const [languageInput, setLanguageInput] = useState(
    user?.language || "en-US"
  );
  const [nameError, setNameError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [monitorCount, setMonitorCount] = useState(0);
  const [statusPageCount, setStatusPageCount] = useState(0);
  const [avgLatencyMs, setAvgLatencyMs] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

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
        setAvgLatencyMs(monRes.summary?.avgResponseMs ?? null);
        setStatusPageCount(spRes.length || 0);
      } catch {
        // Keep 0 fallback
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const displayName = user?.name || user?.email?.split("@")[0] || "Operator";
  const shortUserId = String(user?.id || user?._id || "00000000").slice(-8);

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      toast.error("Please upload a PNG, JPEG, or WebP image.");
      return;
    }
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      setAvatarInput(dataUrl);
    } catch (err) {
      toast.error(err.message || "Could not process image.");
    }
  };

  const handleCancelChanges = () => {
    setNameInput(user?.name || "");
    setAvatarInput(user?.avatar || null);
    setTimezoneInput(user?.timezone || "America/New_York");
    setDateFormatInput(user?.dateFormat || "YYYY-MM-DD");
    setLanguageInput(user?.language || "en-US");
    setNameError("");
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setNameError("");

    const parsed = profileSchema.safeParse({
      name: nameInput,
      timezone: timezoneInput,
      dateFormat: dateFormatInput,
      language: languageInput,
    });
    if (!parsed.success) {
      setNameError(parsed.error.issues[0]?.message || "Invalid profile input");
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfile({
        ...parsed.data,
        avatar: avatarInput,
      });
      toast.success("Profile & preferences saved");
    } catch (err) {
      const msg =
        err.response?.data?.message || "Failed to update profile.";
      setNameError(msg);
      toast.error(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await deleteAccount();
      toast.success("Account deleted");
      navigate("/register", { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete account.");
      setDeletingAccount(false);
    }
  };

  const showProfile = activeTab === "all";
  const showNotifications =
    activeTab === "all" || activeTab === "notifications";
  const showUsage = activeTab === "all" || activeTab === "usage";
  const showDanger = activeTab === "all" || activeTab === "danger";

  const monitorQuotaPct = Math.min(100, Math.round((monitorCount / 50) * 100));
  const pageQuotaPct = Math.min(100, Math.round((statusPageCount / 10) * 100));

  return (
    <AppLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Page Header */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              PingWatch / Workspace Settings
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Workspace Settings
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage your account identity, alerting channels, regional
              preferences, and workspace usage.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#15803D]">
              <CheckCircle2 size={14} />
              Auto-sync enabled
            </span>
          </div>
        </section>

        {/* Horizontal Tab Strip (Matches Stitch) */}
        <nav className="flex items-center gap-2 overflow-x-auto pb-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-lg px-3.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#4F46E5] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
                {tab.id === "notifications" && (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-emerald-50 text-[#15803D]"
                    }`}
                  >
                    1 Active
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Main Mosaic Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: User Profile + Notification Channels (7 Cols) */}
          {(showProfile || showNotifications) && (
            <div
              className={`space-y-6 ${
                activeTab === "all" ? "lg:col-span-7" : "lg:col-span-12"
              }`}
            >
              {showProfile && (
                <form
                  onSubmit={handleSaveProfile}
                  className="space-y-6 rounded-xl border border-slate-200 bg-white p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        User Profile &amp; Preferences
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Manage your account identity and regional telemetry
                        displays.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-semibold text-[#4F46E5]">
                      <ShieldCheck size={13} />
                      {user?.role === "admin"
                        ? "Workspace Admin"
                        : "Account Owner"}
                    </span>
                  </div>

                  {/* Avatar & Identity Quickstrip */}
                  <div className="flex flex-col items-start gap-5 rounded-xl border border-slate-200/80 bg-[#EFF4FF]/60 p-4 sm:flex-row sm:items-center">
                    <div className="group relative shrink-0">
                      {avatarInput ? (
                        <img
                          src={avatarInput}
                          alt={displayName}
                          className="h-20 w-20 rounded-full border-2 border-white object-cover shadow-xs"
                        />
                      ) : (
                        <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-white bg-[#4F46E5] text-2xl font-bold text-white shadow-xs">
                          {displayName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-900/45 text-white opacity-0 transition-opacity group-hover:opacity-100"
                        aria-label="Quick change photo"
                      >
                        <Camera size={20} />
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handlePhotoSelect}
                        className="hidden"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-lg font-semibold capitalize text-slate-900">
                          {displayName}
                        </span>
                        <span className="font-mono text-xs text-slate-400">
                          ID: usr_{shortUserId}
                        </span>
                      </div>
                      <p className="truncate text-xs text-slate-600">
                        {user?.email}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1.5">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Upload size={13} />
                          Change Photo
                        </button>
                        {avatarInput && (
                          <button
                            type="button"
                            onClick={() => setAvatarInput(null)}
                            className="inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-medium text-[#DC2626] hover:bg-red-50"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Form Fields Grid */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="profile-name"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Full Name
                      </label>
                      <input
                        id="profile-name"
                        type="text"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-sm text-slate-900 focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                      />
                      {nameError && (
                        <p className="mt-1 text-xs text-[#DC2626]">
                          {nameError}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Email Address
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          type="email"
                          readOnly
                          value={user?.email || ""}
                          className="h-10 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pr-9 pl-3 text-sm text-slate-600 focus:outline-none"
                        />
                        <CheckCircle2
                          size={16}
                          className="absolute top-1/2 right-3 -translate-y-1/2 text-[#16A34A]"
                          title="Verified Email"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="profile-timezone"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Timezone (Telemetry &amp; Reports)
                      </label>
                      <select
                        id="profile-timezone"
                        value={timezoneInput}
                        onChange={(e) => setTimezoneInput(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-sm text-slate-900 focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                      >
                        {TIMEZONES.map((tz) => (
                          <option key={tz.value} value={tz.value}>
                            {tz.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="profile-date-format"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Date &amp; Time Format
                      </label>
                      <select
                        id="profile-date-format"
                        value={dateFormatInput}
                        onChange={(e) => setDateFormatInput(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-sm text-slate-900 focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                      >
                        {DATE_FORMATS.map((df) => (
                          <option key={df.value} value={df.value}>
                            {df.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="profile-language"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Console Language
                      </label>
                      <select
                        id="profile-language"
                        value={languageInput}
                        onChange={(e) => setLanguageInput(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-sm text-slate-900 focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                      >
                        {LANGUAGES.map((lang) => (
                          <option key={lang.value} value={lang.value}>
                            {lang.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <Lock size={14} className="text-[#16A34A]" />
                      JWT &amp; HTTP-Only Session Protected
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCancelChanges}
                        className="h-9 rounded-lg px-4 text-xs font-medium text-slate-600 hover:bg-slate-100"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-5 text-xs font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60"
                      >
                        <Save size={14} />
                        {savingProfile ? "Saving..." : "Save Changes"}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {showNotifications && (
                <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-semibold text-slate-900">
                          Notification Channels &amp; Escalations
                        </h2>
                        <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4F46E5]">
                          1 Connected
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Live routes triggered on status degradations or downtime
                        checks.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#4F46E5] shadow-xs">
                          <Mail size={18} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              Email Dispatcher
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-semibold text-[#15803D]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                              Connected
                            </span>
                          </div>
                          <p className="truncate text-xs text-slate-600">
                            {user?.email}
                          </p>
                        </div>
                      </div>
                    </div>

                    {[
                      {
                        name: "Slack Workspace",
                        desc: "Channel webhook notifications (#ops-alerts)",
                      },
                      {
                        name: "PagerDuty Integration",
                        desc: "On-call escalation policy",
                      },
                      {
                        name: "Discord & Generic Webhooks",
                        desc: "Broadcast JSON payloads to HTTP endpoints",
                      },
                    ].map((ch) => (
                      <div
                        key={ch.name}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 opacity-60"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-200 text-slate-500">
                            <Lock size={15} />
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
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Right Column: Plan & Usage + Probing Geographies + Danger Zone (5 Cols) */}
          {(showUsage || showDanger) && (
            <div
              className={`space-y-6 ${
                activeTab === "all" ? "lg:col-span-5" : "lg:col-span-12"
              }`}
            >
              {showUsage && (
                <>
                  <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Current Plan
                        </p>
                        <h2 className="mt-0.5 text-lg font-semibold text-slate-900">
                          Starter Workspace
                        </h2>
                      </div>
                      <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#15803D]">
                        Free Tier
                      </span>
                    </div>

                    <div className="space-y-3 border-t border-slate-100 pt-4">
                      <div>
                        <div className="flex justify-between text-xs font-medium">
                          <span className="text-slate-600">
                            Active Heartbeat Monitors
                          </span>
                          <span className="text-slate-900 tabular-nums">
                            {monitorCount} / 50 ({monitorQuotaPct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#4F46E5] transition-all"
                            style={{ width: `${monitorQuotaPct}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-medium">
                          <span className="text-slate-600">
                            Hosted Status Pages
                          </span>
                          <span className="text-slate-900 tabular-nums">
                            {statusPageCount} / 10 ({pageQuotaPct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#16A34A] transition-all"
                            style={{ width: `${pageQuotaPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg bg-[#F8FAFC] px-3 py-2.5 text-xs text-slate-600">
                      Check Cadence Resolution:{" "}
                      <strong className="text-slate-800">
                        1-minute interval enabled
                      </strong>
                    </div>
                  </section>

                  <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-semibold text-slate-900">
                        Probing Geographies
                      </h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
                        <Globe size={12} />
                        1 Node Live
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-[#F8FAFC] px-3.5 py-2.5 text-xs">
                      <span className="font-medium text-slate-800">
                        Primary Node: PingWatch Worker
                      </span>
                      <span className="font-semibold text-[#16A34A] tabular-nums">
                        {avgLatencyMs != null ? `${avgLatencyMs}ms avg` : "Active"}
                      </span>
                    </div>
                  </section>
                </>
              )}

              {showDanger && (
                <section className="space-y-4 rounded-xl border border-red-200 bg-white p-6">
                  <div className="border-b border-red-100 pb-3">
                    <h2 className="text-base font-semibold text-[#B91C1C]">
                      Session &amp; Danger Zone
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Irreversible actions affecting telemetry logs, incident
                      records, and workspace access.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        Sign out of this device
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Revokes your active refresh token cookie.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={handleLogout}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <LogOut size={13} />
                      {loggingOut ? "Signing out..." : "Sign Out"}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/50 p-3.5">
                    <div>
                      <p className="text-xs font-semibold text-[#B91C1C]">
                        Delete Account &amp; Purge Telemetry
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Permanently removes all monitors, checks, incidents, and
                        status pages.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteOpen(true)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      <Trash2 size={13} />
                      Delete Account
                    </button>
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={deleteOpen}
        title="Delete Account Permanently?"
        description={`This will permanently delete your account (${user?.email || ""}) and all monitors, check logs, incident records, and public status pages. This action cannot be undone.`}
        confirmLabel="Delete My Account"
        loading={deletingAccount}
        onConfirm={handleConfirmDeleteAccount}
        onCancel={() => setDeleteOpen(false)}
      />
    </AppLayout>
  );
}
