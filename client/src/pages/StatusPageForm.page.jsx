import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { z } from "zod";
import { AlertCircle, ArrowLeft, ChevronRight, Globe } from "lucide-react";
import AppLayout from "../components/AppLayout";
import StatusBadge from "../components/StatusBadge";
import { fetchMonitors } from "../api/monitors.api";
import {
  createStatusPage,
  fetchStatusPageById,
  updateStatusPage,
} from "../api/statusPages.api";

const statusPageFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(100, "Title must be at most 100 characters"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters")
    .max(60, "Slug must be at most 60 characters")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug may only contain lowercase letters, numbers, and hyphens"
    ),
  description: z.string().trim().max(500).optional(),
  monitors: z.array(z.string()),
  isPublic: z.boolean(),
});

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function StatusPageFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [allMonitors, setAllMonitors] = useState([]);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [description, setDescription] = useState("");
  const [selectedMonitors, setSelectedMonitors] = useState([]);
  const [isPublic, setIsPublic] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const monRes = await fetchMonitors();
        if (!mounted) return;
        setAllMonitors(monRes.monitors || []);

        if (isEdit) {
          const page = await fetchStatusPageById(id);
          if (!mounted || !page) return;
          setTitle(page.title || "");
          setSlug(page.slug || "");
          setDescription(page.description || "");
          setIsPublic(Boolean(page.isPublic));
          setSelectedMonitors(
            (page.monitors || []).map((m) =>
              typeof m === "string" ? m : m._id
            )
          );
        }
      } catch (err) {
        if (mounted) {
          setFormError(
            err.response?.data?.message || "Failed to load status page."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [id, isEdit]);

  const handleTitleChange = (val) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const toggleMonitor = (monitorId) => {
    setSelectedMonitors((prev) =>
      prev.includes(monitorId)
        ? prev.filter((item) => item !== monitorId)
        : [...prev, monitorId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});

    const payload = {
      title: title.trim(),
      slug: slug.trim().toLowerCase(),
      description: description.trim(),
      monitors: selectedMonitors,
      isPublic,
    };

    const parsed = statusPageFormSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        await updateStatusPage(id, payload);
        toast.success("Status page updated");
      } else {
        await createStatusPage(payload);
        toast.success("Status page created");
      }
      navigate("/status-pages");
    } catch (err) {
      setFormError(
        err.response?.data?.message || "Failed to save status page."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <section className="flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Link to="/status-pages" className="hover:text-[#4F46E5]">
                Status Pages
              </Link>
              <ChevronRight size={14} />
              <span className="text-slate-900">
                {isEdit ? "Edit Page" : "New Status Page"}
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
              {isEdit ? "Edit Status Page" : "Create Public Status Page"}
            </h1>
          </div>

          <Link
            to="/status-pages"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={14} />
            Back
          </Link>
        </section>

        {loading ? (
          <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {formError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#B91C1C]">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
              <div>
                <label
                  htmlFor="sp-title"
                  className="block text-xs font-medium text-slate-700"
                >
                  Page Title
                </label>
                <input
                  id="sp-title"
                  type="text"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Acme Cloud Services"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#4F46E5] focus:outline-none"
                />
                {fieldErrors.title && (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {fieldErrors.title}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="sp-slug"
                  className="block text-xs font-medium text-slate-700"
                >
                  Public URL Slug
                </label>
                <div className="mt-1.5 flex items-center overflow-hidden rounded-lg border border-slate-200 focus-within:border-[#4F46E5]">
                  <span className="border-r border-slate-200 bg-[#F8FAFC] px-3 py-2.5 font-mono text-xs text-slate-500">
                    /s/
                  </span>
                  <input
                    id="sp-slug"
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(e.target.value);
                    }}
                    placeholder="acme-cloud"
                    className="h-10 flex-1 px-3 font-mono text-sm focus:outline-none"
                  />
                </div>
                {fieldErrors.slug && (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {fieldErrors.slug}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="sp-desc"
                  className="block text-xs font-medium text-slate-700"
                >
                  Subtitle / Description (Optional)
                </label>
                <textarea
                  id="sp-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Real-time infrastructure health, telemetry & incident log"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                <div className="flex items-center gap-3">
                  <Globe size={18} className="text-[#4F46E5]" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Publish Publicly
                    </p>
                    <p className="text-[11px] text-slate-500">
                      When enabled, anyone with `/s/{slug || "slug"}` can view
                      status updates.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="h-4 w-4 accent-[#4F46E5]"
                />
              </label>
            </section>

            {/* Monitor Selection */}
            <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Attached Monitors ({selectedMonitors.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Choose which monitors appear on this status page.
                </p>
              </div>

              {allMonitors.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                  No monitors exist yet.{" "}
                  <Link
                    to="/monitors/new"
                    className="font-semibold text-[#4F46E5] hover:underline"
                  >
                    Create a monitor first
                  </Link>
                  .
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {allMonitors.map((m) => {
                    const checked = selectedMonitors.includes(m._id);
                    return (
                      <label
                        key={m._id}
                        className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 hover:bg-[#EEF2FF]/30"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleMonitor(m._id)}
                            className="h-4 w-4 accent-[#4F46E5]"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {m.name}
                            </p>
                            <p className="truncate font-mono text-xs text-slate-500">
                              {m.url}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={m.status} isPaused={m.isPaused} />
                      </label>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="flex justify-end gap-3">
              <Link
                to="/status-pages"
                className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-10 items-center rounded-lg bg-[#4F46E5] px-6 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60"
              >
                {submitting
                  ? "Saving..."
                  : isEdit
                    ? "Save Status Page"
                    : "Publish Status Page"}
              </button>
            </div>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
