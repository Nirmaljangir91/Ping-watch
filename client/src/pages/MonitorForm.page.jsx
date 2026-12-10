import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { z } from "zod";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  ChevronRight,
  Globe,
  Info,
  Lock,
  Mail,
  Plus,
  PlusCircle,
  Radio,
  ShieldCheck,
  Terminal,
  Trash2,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import {
  createMonitor,
  fetchMonitorById,
  testMonitorEndpoint,
  updateMonitor,
} from "../api/monitors.api";

const INTERVAL_OPTIONS = [
  { value: 30, label: "30s", tag: "PRO", disabled: true },
  { value: 60, label: "1 min", tag: "Fast", disabled: false },
  { value: 300, label: "5 min", tag: "Recommended", disabled: false },
  { value: 600, label: "10 min", tag: "Economic", disabled: false },
  { value: 1800, label: "30 min", tag: "Low Traffic", disabled: false },
];

const HTTP_VERBS = ["GET", "HEAD", "POST", "PUT"];
const PRESET_CODES = [200, 201, 204, 301, 302];

const monitorFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Friendly name is required")
    .max(100, "Name must be at most 100 characters"),
  url: z
    .string()
    .trim()
    .url("Enter a valid URL (e.g. https://api.example.com/health)")
    .refine(
      (v) => /^https?:\/\//i.test(v),
      "URL must start with http:// or https://"
    ),
  method: z.enum(["GET", "HEAD", "POST", "PUT"]),
  intervalSec: z.number().int(),
  timeoutMs: z.number().int().min(3000).max(30000),
  expectedStatusCodes: z
    .array(z.number().int().min(100).max(599))
    .min(1, "Select at least one expected status code"),
  headers: z
    .array(
      z.object({
        key: z.string().trim().min(1, "Header key cannot be empty").max(100),
        value: z.string().trim().max(500),
      })
    )
    .max(10),
  keyword: z.string().trim().max(200).optional(),
  failureThreshold: z.number().int().min(1).max(10),
  tags: z.array(z.string().trim().min(1).max(32)).max(10),
});

export default function MonitorFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loadingInitial, setLoadingInitial] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [method, setMethod] = useState("GET");
  const [intervalSec, setIntervalSec] = useState(300);
  const [timeoutMs, setTimeoutMs] = useState(10000);
  const [expectedStatusCodes, setExpectedStatusCodes] = useState([200]);
  const [customCodeInput, setCustomCodeInput] = useState("");
  const [headers, setHeaders] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [failureThreshold, setFailureThreshold] = useState(2);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    if (!isEdit) return;
    let mounted = true;
    (async () => {
      try {
        const data = await fetchMonitorById(id);
        const m = data?.monitor;
        if (!mounted || !m) return;
        setName(m.name || "");
        setUrl(m.url || "");
        setMethod(m.method || "GET");
        setIntervalSec(m.intervalSec || 300);
        setTimeoutMs(m.timeoutMs || 10000);
        setExpectedStatusCodes(
          Array.isArray(m.expectedStatusCodes) && m.expectedStatusCodes.length > 0
            ? m.expectedStatusCodes
            : [200]
        );
        setHeaders(Array.isArray(m.headers) ? m.headers : []);
        setKeyword(m.keyword || "");
        setFailureThreshold(m.failureThreshold || 2);
        setTags(Array.isArray(m.tags) ? m.tags : []);
      } catch (err) {
        if (mounted) {
          setFormError(
            err.response?.data?.message || "Failed to load monitor details."
          );
        }
      } finally {
        if (mounted) setLoadingInitial(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id, isEdit]);

  const toggleStatusCode = (code) => {
    setExpectedStatusCodes((prev) => {
      if (prev.includes(code)) {
        return prev.length > 1 ? prev.filter((c) => c !== code) : prev;
      }
      return [...prev, code];
    });
  };

  const handleAddCustomCode = () => {
    const code = Number(customCodeInput.trim());
    if (!Number.isInteger(code) || code < 100 || code > 599) {
      toast.error("Enter a valid HTTP code (100–599).");
      return;
    }
    if (!expectedStatusCodes.includes(code)) {
      setExpectedStatusCodes((prev) => [...prev, code]);
    }
    setCustomCodeInput("");
  };

  const handleAddHeader = () => {
    if (headers.length >= 10) {
      toast.error("Maximum 10 custom headers allowed.");
      return;
    }
    setHeaders((prev) => [...prev, { key: "", value: "" }]);
  };

  const handleUpdateHeader = (index, field, val) => {
    setHeaders((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: val } : item))
    );
  };

  const handleRemoveHeader = (index) => {
    setHeaders((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAddTag = () => {
    const cleaned = tagInput.trim().toLowerCase();
    if (!cleaned) return;
    if (tags.length >= 10) {
      toast.error("Maximum 10 tags allowed.");
      return;
    }
    if (!tags.includes(cleaned)) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagInput("");
  };

  const buildPayload = () => ({
    name: name.trim(),
    url: url.trim(),
    method,
    intervalSec,
    timeoutMs,
    expectedStatusCodes,
    headers: headers
      .map((h) => ({ key: h.key.trim(), value: h.value.trim() }))
      .filter((h) => h.key.length > 0),
    keyword: keyword.trim() ? keyword.trim() : null,
    failureThreshold,
    tags,
  });

  const handleTestEndpoint = async () => {
    setTestResult(null);
    setFieldErrors((prev) => ({ ...prev, url: undefined }));

    const urlCheck = monitorFormSchema.shape.url.safeParse(url);
    if (!urlCheck.success) {
      setFieldErrors((prev) => ({
        ...prev,
        url: urlCheck.error.issues[0]?.message,
      }));
      return;
    }

    setTesting(true);
    try {
      const result = await testMonitorEndpoint({
        url: url.trim(),
        method,
        timeoutMs,
        expectedStatusCodes,
        headers: headers
          .map((h) => ({ key: h.key.trim(), value: h.value.trim() }))
          .filter((h) => h.key.length > 0),
        keyword: keyword.trim() ? keyword.trim() : null,
      });
      setTestResult(result);
    } catch (err) {
      setTestResult({
        ok: false,
        statusCode: null,
        responseMs: null,
        error: err.response?.data?.message || "Endpoint probe failed.",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});

    const payload = buildPayload();
    const parsed = monitorFormSchema.safeParse({
      ...payload,
      keyword: payload.keyword ?? "",
    });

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
        await updateMonitor(id, payload);
        toast.success("Monitor updated successfully");
        navigate(`/monitors/${id}`);
      } else {
        const created = await createMonitor(payload);
        toast.success("Monitor created! Initial check queued.");
        navigate(created?._id ? `/monitors/${created._id}` : "/monitors");
      }
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.message ||
          "Failed to save monitor."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Top Context & Breadcrumb Bar */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Link to="/monitors" className="hover:text-[#4F46E5]">
                Monitors
              </Link>
              <ChevronRight size={14} />
              <span className="text-slate-900">
                {isEdit ? "Edit Monitor" : "New Monitor"}
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              {isEdit
                ? "Edit Synthetic Monitor"
                : "Create New Synthetic Monitor"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Configure real-time synthetic uptime checks, HTTP assertion rules,
              and automated alerting triggers.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled
              title="Post-launch feature"
              className="inline-flex h-9 cursor-not-allowed items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-400"
            >
              <Terminal size={14} />
              Import cURL
            </button>
            <Link
              to="/monitors"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft size={14} />
              Back
            </Link>
          </div>
        </section>

        {loadingInitial ? (
          <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {formError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-[#B91C1C]">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Stitch 2-Column Layout: 7 Cols Left / 5 Cols Right */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* LEFT COLUMN (7 Cols) */}
              <div className="space-y-6 lg:col-span-7">
                {/* Section 1: Basic Information */}
                <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2">
                      <Globe size={18} className="text-[#4F46E5]" />
                      <h2 className="text-base font-semibold text-slate-900">
                        Basic Information
                      </h2>
                    </div>
                    <span className="text-xs font-medium text-slate-400">
                      Step 1 of 2
                    </span>
                  </div>

                  {/* Protocol Selector Tabs */}
                  <div>
                    <label className="text-xs font-medium text-slate-700">
                      Monitor Type
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-[#EFF4FF] p-1 sm:grid-cols-5">
                      <button
                        type="button"
                        className="flex items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#4F46E5] shadow-xs"
                      >
                        <Activity size={14} />
                        HTTP(s)
                      </button>
                      {["TCP Port", "Ping (ICMP)", "DNS", "SSL Only"].map(
                        (type) => (
                          <button
                            key={type}
                            type="button"
                            disabled
                            title="Post-launch protocol"
                            className="flex cursor-not-allowed items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-medium text-slate-400"
                          >
                            {type}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* Friendly Name */}
                  <div>
                    <label
                      htmlFor="monitor-name"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Friendly Name
                    </label>
                    <input
                      id="monitor-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Main Production Website & API Gateway"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                    />
                    {fieldErrors.name && (
                      <p className="mt-1 text-xs text-[#DC2626]">
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>

                  {/* Target Endpoint URL + Test Button */}
                  <div>
                    <label
                      htmlFor="monitor-url"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Target Endpoint URL (Must support HTTPS / HTTP)
                    </label>
                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                      <input
                        id="monitor-url"
                        type="url"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://api.example.com/v1/health"
                        className="h-10 flex-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={testing}
                        onClick={handleTestEndpoint}
                        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#EEF2FF] px-4 text-xs font-semibold text-[#4F46E5] transition-colors hover:bg-indigo-100 disabled:opacity-60"
                      >
                        <Radio size={14} />
                        {testing ? "Probing..." : "Test Endpoint"}
                      </button>
                    </div>
                    {fieldErrors.url && (
                      <p className="mt-1 text-xs text-[#DC2626]">
                        {fieldErrors.url}
                      </p>
                    )}

                    {testResult && (
                      <div
                        className={`mt-2.5 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                          testResult.ok
                            ? "border-emerald-200 bg-[#DCFCE7]/60 text-[#15803D]"
                            : "border-red-200 bg-[#FEE2E2]/60 text-[#B91C1C]"
                        }`}
                      >
                        {testResult.ok ? (
                          <CheckCircle2 size={15} />
                        ) : (
                          <AlertCircle size={15} />
                        )}
                        <span>
                          {testResult.ok
                            ? `Target Reachable (${testResult.responseMs}ms • HTTP ${testResult.statusCode})`
                            : `Probe Failed: ${testResult.error || `HTTP ${testResult.statusCode}`}`}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Tags */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Tags (Optional)
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        type="text"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddTag();
                          }
                        }}
                        placeholder="e.g. prod, api, billing"
                        className="h-9 flex-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-xs text-slate-900 focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddTag}
                        className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Add Tag
                      </button>
                    </div>
                    {tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {tags.map((t) => (
                          <span
                            key={t}
                            className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-[#4F46E5]"
                          >
                            {t}
                            <button
                              type="button"
                              onClick={() =>
                                setTags((prev) =>
                                  prev.filter((item) => item !== t)
                                )
                              }
                              className="hover:text-indigo-900"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-[#EFF4FF]/60 p-3 text-xs text-slate-600">
                    <Info size={15} className="mt-0.5 shrink-0 text-[#4F46E5]" />
                    <span>
                      SSRF Protection Active: Loopback, private IPs, and cloud
                      metadata addresses are automatically blocked.
                    </span>
                  </div>
                </section>

                {/* Section 2: Probing Cadence & HTTP Rules */}
                <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={18} className="text-[#4F46E5]" />
                      <h2 className="text-base font-semibold text-slate-900">
                        Probing Cadence &amp; HTTP Rules
                      </h2>
                    </div>
                    <span className="text-xs font-medium text-slate-400">
                      Step 2 of 2
                    </span>
                  </div>

                  {/* Check Interval */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Check Interval
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {INTERVAL_OPTIONS.map((opt) => {
                        const active = intervalSec === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={opt.disabled}
                            onClick={() => setIntervalSec(opt.value)}
                            className={`flex flex-col items-center rounded-lg border px-3 py-2 text-center transition-colors ${
                              opt.disabled
                                ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                                : active
                                  ? "border-[#4F46E5] bg-indigo-50 text-[#4F46E5]"
                                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <span className="text-xs font-semibold">
                              {opt.label}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {opt.tag}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* HTTP Verb + Request Timeout */}
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        HTTP Verb
                      </label>
                      <div className="mt-2 grid grid-cols-4 gap-1.5 rounded-lg bg-[#EFF4FF] p-1">
                        {HTTP_VERBS.map((verb) => (
                          <button
                            key={verb}
                            type="button"
                            onClick={() => setMethod(verb)}
                            className={`h-8 rounded-md text-xs font-semibold transition-colors ${
                              method === verb
                                ? "bg-white text-[#4F46E5] shadow-xs"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            {verb}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-medium text-slate-700">
                          Request Timeout
                        </label>
                        <span className="font-semibold text-[#4F46E5] tabular-nums">
                          {Math.round(timeoutMs / 1000)} seconds
                        </span>
                      </div>
                      <input
                        type="range"
                        min={3000}
                        max={30000}
                        step={1000}
                        value={timeoutMs}
                        onChange={(e) => setTimeoutMs(Number(e.target.value))}
                        className="mt-3 w-full accent-[#4F46E5]"
                      />
                      <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                        <span>3s</span>
                        <span>30s</span>
                      </div>
                    </div>
                  </div>

                  {/* Expected HTTP Status Codes */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Expected HTTP Status Codes
                    </label>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {[...new Set([...PRESET_CODES, ...expectedStatusCodes])]
                        .sort((a, b) => a - b)
                        .map((code) => {
                          const active = expectedStatusCodes.includes(code);
                          return (
                            <button
                              key={code}
                              type="button"
                              onClick={() => toggleStatusCode(code)}
                              className={`h-8 rounded-lg border px-3 text-xs font-semibold tabular-nums transition-colors ${
                                active
                                  ? "border-[#4F46E5] bg-indigo-50 text-[#4F46E5]"
                                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                              }`}
                            >
                              {code}
                            </button>
                          );
                        })}

                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={100}
                          max={599}
                          value={customCodeInput}
                          onChange={(e) => setCustomCodeInput(e.target.value)}
                          placeholder="Code"
                          className="h-8 w-20 rounded-lg border border-slate-200 px-2 text-xs tabular-nums focus:border-[#4F46E5] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddCustomCode}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Plus size={13} />
                          Add
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Custom Request Headers */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-700">
                        Custom Request Headers (Optional)
                      </label>
                      <button
                        type="button"
                        onClick={handleAddHeader}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:underline"
                      >
                        <PlusCircle size={13} />
                        Add Header
                      </button>
                    </div>

                    {headers.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {headers.map((h, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={h.key}
                              onChange={(e) =>
                                handleUpdateHeader(idx, "key", e.target.value)
                              }
                              placeholder="Header Name"
                              className="h-9 w-1/3 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 font-mono text-xs focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                            />
                            <input
                              type="text"
                              value={h.value}
                              onChange={(e) =>
                                handleUpdateHeader(idx, "value", e.target.value)
                              }
                              placeholder="Header Value"
                              className="h-9 flex-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 font-mono text-xs focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveHeader(idx)}
                              className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                              aria-label="Remove header"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Keyword Assertion */}
                  <div>
                    <label
                      htmlFor="keyword"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Keyword Assertion (Optional — fails if absent from body)
                    </label>
                    <input
                      id="keyword"
                      type="text"
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      placeholder='e.g. "status":"ok"'
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 font-mono text-sm focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                    />
                  </div>
                </section>

                {/* Section 3: SSL & Certificate Radar (Post-launch Stitch Preview) */}
                <section className="rounded-xl border border-slate-200 bg-white p-6 opacity-75">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Lock size={16} className="text-slate-400" />
                      <div>
                        <h2 className="text-sm font-semibold text-slate-800">
                          SSL &amp; Certificate Radar
                        </h2>
                        <p className="text-xs text-slate-500">
                          Proactive cryptographic telemetry &amp; expiration
                          prevention
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-500">
                      Post-launch
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {[
                      { d: "30 Days Before", s: "Low urgency" },
                      { d: "14 Days Before", s: "Warning" },
                      { d: "7 Days Before", s: "Critical page" },
                    ].map((tier) => (
                      <div
                        key={tier.d}
                        className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-2.5 text-center"
                      >
                        <p className="text-xs font-semibold text-slate-600">
                          {tier.d}
                        </p>
                        <p className="text-[10px] text-slate-400">{tier.s}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* RIGHT COLUMN (5 Cols): Incident Notification Mesh + Flapping + Actions */}
              <div className="space-y-6 lg:col-span-5">
                <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
                    <Bell size={18} className="text-[#4F46E5]" />
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        Incident Notification Mesh
                      </h2>
                      <p className="text-xs text-slate-500">
                        Automated routes triggered upon downtime detection.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
                          <Mail size={15} />
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            Team Email Dispatch
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {user?.email || "Account email"}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-semibold text-[#15803D]">
                        Active
                      </span>
                    </div>

                    {[
                      { name: "Slack Webhook", desc: "#production-ops-alerts" },
                      { name: "PagerDuty Tier 1", desc: "On-call escalation" },
                      { name: "SMS Emergency Broadcast", desc: "SMS gateway" },
                    ].map((ch) => (
                      <div
                        key={ch.name}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 opacity-60"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-200 text-slate-500">
                            <Lock size={14} />
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-slate-700">
                              {ch.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {ch.desc}
                            </p>
                          </div>
                        </div>
                        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          Post-launch
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Flapping Prevention Rule */}
                <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Flapping Prevention Rule
                  </h2>
                  <p className="text-xs text-slate-500">
                    Trigger an incident alert only after{" "}
                    <strong className="text-slate-800">
                      {failureThreshold}
                    </strong>{" "}
                    consecutive failed check
                    {failureThreshold === 1 ? "" : "s"} to prevent transient
                    spikes.
                  </p>
                  <select
                    value={failureThreshold}
                    onChange={(e) =>
                      setFailureThreshold(Number(e.target.value))
                    }
                    className="h-10 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-semibold text-slate-800 focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} Failed Check{n === 1 ? "" : "s"}
                      </option>
                    ))}
                  </select>
                </section>

                {/* Save Action Card */}
                <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Probe Method</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {method} • {Math.round(timeoutMs / 1000)}s timeout
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Cadence</span>
                    <span className="font-semibold text-slate-800">
                      Every {Math.round(intervalSec / 60)} min
                    </span>
                  </div>
                  <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-4 sm:flex-row">
                    <Link
                      to="/monitors"
                      className="inline-flex h-10 flex-1 items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </Link>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-[#4F46E5] px-5 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60"
                    >
                      {submitting
                        ? "Saving..."
                        : isEdit
                          ? "Save Changes"
                          : "Create Monitor"}
                    </button>
                  </div>
                </section>
              </div>
            </div>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
