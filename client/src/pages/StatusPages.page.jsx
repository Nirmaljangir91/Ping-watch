import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  CloudCheck,
  Copy,
  Edit3,
  ExternalLink,
  Globe,
  Layers,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import StatusBadge from "../components/StatusBadge";
import ConfirmModal from "../components/ConfirmModal";
import { deleteStatusPage, fetchStatusPages } from "../api/statusPages.api";

export default function StatusPagesPage() {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPages = useCallback(async () => {
    try {
      const data = await fetchStatusPages();
      setPages(data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load status pages.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPages();
  }, [loadPages]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter(
      (p) =>
        p.title?.toLowerCase().includes(q) || p.slug?.toLowerCase().includes(q)
    );
  }, [pages, searchQuery]);

  const stats = useMemo(() => {
    const publicCount = pages.filter((p) => p.isPublic).length;
    const totalMonitors = pages.reduce(
      (acc, p) => acc + (p.monitors?.length || 0),
      0
    );
    return {
      total: pages.length,
      publicCount,
      totalMonitors,
    };
  }, [pages]);

  const handleCopyUrl = async (slug) => {
    const url = `${window.location.origin}/s/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Public status URL copied");
    } catch {
      toast.error("Could not copy URL");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteStatusPage(deleteTarget._id);
      toast.success(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
      await loadPages();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete status page.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout searchValue={searchQuery} onSearchChange={setSearchQuery}>
      <div className="space-y-6">
        {/* Header */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Monitoring Network • Public &amp; Internal Telemetry
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
              Status Pages
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Share real-time service health and incident history with your
              customers.
            </p>
          </div>

          <Link
            to="/status-pages/new"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#4F46E5] px-4 text-sm font-medium text-white hover:bg-[#4338CA]"
          >
            <Plus size={16} />
            Create Status Page
          </Link>
        </section>

        {/* Summary Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Pages</span>
              <Layers size={16} className="text-[#4F46E5]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
              {stats.total}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Public Pages</span>
              <Globe size={16} className="text-[#16A34A]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
              {stats.publicCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Attached Monitors</span>
              <CloudCheck size={16} className="text-[#4F46E5]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
              {stats.totalMonitors}
            </p>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#B91C1C]">
            {error}
          </div>
        )}

        {/* List / Empty */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <CloudCheck size={30} className="mx-auto text-[#4F46E5]" />
            <h2 className="mt-3 text-lg font-semibold text-slate-900">
              {pages.length === 0
                ? "No status pages created yet"
                : "No status pages match your search"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Publish a clean public URL like <code className="font-mono">/s/acme</code>{" "}
              for your users.
            </p>
            {pages.length === 0 && (
              <Link
                to="/status-pages/new"
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-[#4F46E5] px-4 text-sm font-medium text-white hover:bg-[#4338CA]"
              >
                <Plus size={16} />
                Create Status Page
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((page) => {
              const attached = Array.isArray(page.monitors) ? page.monitors : [];
              const hasDown = attached.some((m) => !m.isPaused && m.status === "down");
              const hasDegraded = attached.some(
                (m) => !m.isPaused && m.status === "degraded"
              );

              return (
                <div
                  key={page._id}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-lg font-semibold text-slate-900">
                          {page.title}
                        </h2>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            page.isPublic
                              ? "bg-[#DCFCE7] text-[#15803D]"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {page.isPublic ? (
                            <>
                              <Globe size={11} />
                              Public
                            </>
                          ) : (
                            <>
                              <Lock size={11} />
                              Private (Draft)
                            </>
                          )}
                        </span>
                        {attached.length > 0 && (
                          <StatusBadge
                            status={
                              hasDown
                                ? "down"
                                : hasDegraded
                                  ? "degraded"
                                  : "up"
                            }
                            label={
                              hasDown
                                ? "Outage"
                                : hasDegraded
                                  ? "Degraded"
                                  : "All Operational"
                            }
                          />
                        )}
                      </div>

                      {page.description && (
                        <p className="text-xs text-slate-500">
                          {page.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono text-[#4F46E5]">
                          {window.location.origin}/s/{page.slug}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyUrl(page.slug)}
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          title="Copy public link"
                        >
                          <Copy size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {page.isPublic && (
                        <Link
                          to={`/s/${page.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <ExternalLink size={14} />
                          Preview
                        </Link>
                      )}
                      <Link
                        to={`/status-pages/${page._id}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Edit3 size={14} />
                        Edit Page
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(page)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-xs font-medium text-[#DC2626] hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </div>

                  {/* Attached Monitors Pills */}
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Attached Monitors ({attached.length})
                    </p>
                    {attached.length === 0 ? (
                      <p className="mt-1 text-xs text-slate-400">
                        No monitors attached yet. Edit this page to add monitors.
                      </p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {attached.map((m) => (
                          <Link
                            key={m._id}
                            to={`/monitors/${m._id}`}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-200"
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                m.isPaused
                                  ? "bg-slate-400"
                                  : m.status === "down"
                                    ? "bg-[#DC2626]"
                                    : m.status === "degraded"
                                      ? "bg-[#D97706]"
                                      : "bg-[#16A34A]"
                              }`}
                            />
                            <span>{m.name}</span>
                            {m.lastResponseMs != null && !m.isPaused && (
                              <span className="text-[11px] text-slate-400 tabular-nums">
                                {m.lastResponseMs}ms
                              </span>
                            )}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Status Page?"
        description={`Are you sure you want to delete "${deleteTarget?.title || ""}"? The public URL /s/${deleteTarget?.slug || ""} will stop working immediately.`}
        confirmLabel="Delete Status Page"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
