import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Globe,
  Menu,
  Radio,
  ShieldCheck,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const FEATURES = [
  {
    icon: Zap,
    title: "1-Minute Cadence Checks",
    desc: "Fast synthetic HTTP(S) probes check your endpoints every 1 to 30 minutes with configurable timeouts.",
    tag: "Core Telemetry",
  },
  {
    icon: Bell,
    title: "Instant Incident Alerts",
    desc: "Automatic email notifications when consecutive failure thresholds are breached, plus recovery alerts.",
    tag: "Flapping Guard",
  },
  {
    icon: Globe,
    title: "Branded Public Status Pages",
    desc: "Share clean public /s/your-slug pages with live uptime ribbons, response latency, and incident logs.",
    tag: "Customer Trust",
  },
  {
    icon: Activity,
    title: "Response-Time Telemetry",
    desc: "Track 24h, 7d, and 30d uptime percentages alongside latency area charts and p95 response benchmarks.",
    tag: "Deep Metrics",
  },
  {
    icon: ShieldCheck,
    title: "SSRF-Safe Probing",
    desc: "Strict URL validation and DNS-level IP filtering block loopback, private, and cloud metadata targets.",
    tag: "Built-In Security",
  },
  {
    icon: Terminal,
    title: "Automated Root Cause Logs",
    desc: "Capture HTTP status codes, timeout events, keyword assertion failures, and full outage duration timelines.",
    tag: "Incident History",
  },
];

const STEPS = [
  {
    step: "01",
    label: "SETUP",
    title: "Add Your Endpoint",
    desc: "Drop in your API or web URL, choose check intervals (1m to 30m), HTTP verbs, custom headers, and keyword checks.",
    badge: "GET /api/v1/health • HTTP 200",
  },
  {
    step: "02",
    label: "PROBING",
    title: "Continuous Heartbeat Checks",
    desc: "Our background probe worker monitors your endpoints on schedule and applies flapping prevention before alerting.",
    badge: "2 Consecutive Checks Rule",
  },
  {
    step: "03",
    label: "ACTION",
    title: "Alert & Share Status",
    desc: "Receive immediate incident notifications and keep customers informed on your hosted public status page.",
    badge: "Live Incident Timeline",
  },
];

const FAQS = [
  {
    q: "How does PingWatch prevent false downtime alerts?",
    a: "Every monitor includes a configurable flapping prevention rule (2 consecutive failed checks by default). Transient network hiccups are marked degraded without spamming your team unless failures persist.",
  },
  {
    q: "Do I need to install any agent software on my servers?",
    a: "No agent installation is required. PingWatch runs external synthetic HTTP/HTTPS checks against any publicly reachable endpoint.",
  },
  {
    q: "What happens when a probe detects an error?",
    a: "PingWatch records the HTTP status code, latency, and error reason in your 30-day check log. Once consecutive failures reach your threshold, an ongoing incident is opened and alerts are dispatched.",
  },
  {
    q: "Can I share a status page with my customers?",
    a: "Yes. You can create a public status page with a custom slug (/s/your-brand), attach any of your monitors, and share it without requiring visitors to log in.",
  },
  {
    q: "Is the Hobby plan really free?",
    a: "Yes. You can sign up for free with no credit card required. Paid Pro and Enterprise tiers shown in the pricing table are preview plans for future expansion.",
  },
];

const CURRENT_YEAR = new Date().getFullYear();

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [annualBilling, setAnnualBilling] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="min-h-screen bg-[#f8f9ff] text-[#0b1c30]">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
              <Radio size={18} />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              PingWatch
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-slate-900">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900">
              How it works
            </a>
            <a href="#pricing" className="hover:text-slate-900">
              Pricing
            </a>
            <a href="#faq" className="hover:text-slate-900">
              FAQ
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA]"
              >
                Go to Dashboard
                <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex h-9 items-center rounded-lg px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA]"
                >
                  Start Free Monitoring
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="space-y-2 border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              How it works
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Pricing
            </a>
            <div className="flex gap-2 pt-2">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="flex h-10 flex-1 items-center justify-center rounded-lg bg-[#4F46E5] text-sm font-semibold text-white"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="flex h-10 flex-1 items-center justify-center rounded-lg border border-slate-200 text-sm font-semibold text-slate-700"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="flex h-10 flex-1 items-center justify-center rounded-lg bg-[#4F46E5] text-sm font-semibold text-white"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-14 pb-16 sm:px-6 lg:px-8 lg:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-[#4F46E5]">
            <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
            Real-time HTTP(S) uptime &amp; status page telemetry
          </div>

          <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Know when your site goes down,{" "}
            <span className="text-[#4F46E5]">before your customers do</span>
          </h1>

          <p className="mt-5 text-base leading-7 text-slate-600 sm:text-lg">
            Reliable synthetic heartbeat checks, automated outage detection,
            email alerts, and shareable public status pages that keep your
            engineering team one step ahead.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to={isAuthenticated ? "/dashboard" : "/register"}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#4338CA]"
            >
              {isAuthenticated ? "Open Dashboard" : "Start Free Monitoring"}
              <ArrowRight size={16} />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              See How It Works
            </a>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 size={14} className="text-[#16A34A]" />
              Free to start
            </span>
            <span>No credit card required</span>
            <span>60-second setup</span>
          </div>
        </div>

        {/* Live Console Preview Card */}
        <div className="mx-auto mt-12 max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 bg-[#0F172A] px-5 py-3 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span className="ml-2 font-mono text-slate-400">
                pingwatch.dev/monitors/api-production
              </span>
            </div>
            <span className="hidden items-center gap-1.5 text-emerald-400 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Synchronized 2s ago
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-3">
            <div className="space-y-4 md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Core API Cluster • Production
                  </p>
                  <p className="font-mono text-xs text-[#4F46E5]">
                    https://api.acme-corp.io/v2/health
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#15803D] tabular-nums">
                  <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                  99.98% Uptime
                </span>
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-[11px] text-slate-400">
                  <span>Last 30 checks</span>
                  <span className="font-medium text-[#15803D]">
                    100% Operational (24h)
                  </span>
                </div>
                <div className="flex h-7 items-center gap-1">
                  {Array.from({ length: 30 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-full flex-1 rounded-xs ${
                        idx === 19 ? "bg-[#D97706]" : "bg-[#16A34A]"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Avg Latency</span>
                <span className="text-sm font-semibold text-slate-900 tabular-nums">
                  28ms
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Status Code</span>
                <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                  200 OK
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Check Interval</span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                  <Clock size={12} />1 min
                </span>
              </div>
              <div className="border-t border-slate-200 pt-2.5 text-[11px] text-slate-500">
                P95 Latency: <strong className="text-slate-900">24.6ms</strong> • SSL Valid: <strong className="text-[#15803D]">142d</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Trusted By Logos Strip (Stitch Landing) */}
        <div className="mx-auto mt-14 max-w-5xl text-center">
          <p className="text-xs font-medium tracking-wide text-slate-400">
            Trusted by engineering &amp; SRE teams running critical infrastructure
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-sm font-semibold text-slate-400">
            <span>Acme Cloud</span>
            <span>▲ Vercel</span>
            <span>Supabase</span>
            <span>Datadog</span>
            <span>Stripe</span>
            <span>Render</span>
            <span>Linear</span>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="border-t border-slate-200 bg-white py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
              Production Telemetry
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Engineered for zero false alarms and fast resolution
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              Everything you need to monitor endpoints, validate responses, and
              communicate outages transparently.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-xl border border-slate-200 bg-[#f8f9ff] p-6 transition-colors hover:border-indigo-200"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
                      <Icon size={18} />
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#4F46E5]">
                      {feat.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-t border-slate-200 bg-[#f8f9ff] py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
              Instant Setup
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              How PingWatch protects your uptime
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <div
                key={s.step}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
              >
                <div>
                  <span className="text-xs font-bold tracking-wider text-[#4F46E5]">
                    {s.step} • {s.label}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-slate-900">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {s.desc}
                  </p>
                </div>
                <div className="mt-5 rounded-lg bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-slate-600">
                  {s.badge}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing (Static Preview per README) */}
      <section
        id="pricing"
        className="border-t border-slate-200 bg-white py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
              Simple Pricing
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Scale your uptime monitoring with zero hidden fees
            </h2>

            <div className="mt-6 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] p-1">
              <button
                type="button"
                onClick={() => setAnnualBilling(false)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  !annualBilling
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                Monthly billing
              </button>
              <button
                type="button"
                onClick={() => setAnnualBilling(true)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  annualBilling
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                Annual billing (-20%)
              </button>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Hobby */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Hobby &amp; Starter
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  For indie hackers and side projects.
                </p>
                <p className="mt-5 text-3xl font-bold text-slate-900 tabular-nums">
                  $0{" "}
                  <span className="text-sm font-normal text-slate-500">
                    /mo forever
                  </span>
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
                  {[
                    "HTTP(S) synthetic monitors",
                    "1-minute to 30-minute intervals",
                    "Instant email outage alerts",
                    "30-day check telemetry retention",
                    "Public hosted status pages",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check size={15} className="text-[#16A34A]" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to={isAuthenticated ? "/dashboard" : "/register"}
                className="mt-8 inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#4F46E5] text-sm font-semibold text-white hover:bg-[#4338CA]"
              >
                Get Started Free
              </Link>
            </div>

            {/* Pro (Static Post-Launch) */}
            <div className="flex flex-col justify-between rounded-xl border-2 border-[#4F46E5] bg-[#f8f9ff] p-6">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-slate-900">
                    Pro Fleet
                  </h3>
                  <span className="rounded-full bg-[#4F46E5] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                    Post-Launch
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  For growing teams requiring fast incident loops.
                </p>
                <p className="mt-5 text-3xl font-bold text-slate-900 tabular-nums">
                  ${annualBilling ? 23 : 29}{" "}
                  <span className="text-sm font-normal text-slate-500">
                    /month
                  </span>
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
                  {[
                    "50 high-frequency monitors",
                    "30-second ultra-fast checks",
                    "Slack, PagerDuty & SMS alerts",
                    "Custom domain status page with SSL",
                    "SSL certificate expiration radar",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check size={15} className="text-[#4F46E5]" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                disabled
                className="mt-8 inline-flex h-10 w-full cursor-not-allowed items-center justify-center rounded-lg border border-indigo-200 bg-white text-sm font-semibold text-indigo-400"
              >
                Coming Post-Launch
              </button>
            </div>

            {/* Enterprise (Static Post-Launch) */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-slate-900">
                    Enterprise &amp; Scale
                  </h3>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                    Post-Launch
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  For mission-critical global systems.
                </p>
                <p className="mt-5 text-3xl font-bold text-slate-900 tabular-nums">
                  ${annualBilling ? 79 : 99}{" "}
                  <span className="text-sm font-normal text-slate-500">
                    /month
                  </span>
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
                  {[
                    "250+ tailored monitors",
                    "Private VPC probe agents",
                    "SAML SSO & Role-Based Access",
                    "99.99% service SLA",
                    "Dedicated account architect",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check size={15} className="text-[#16A34A]" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                disabled
                className="mt-8 inline-flex h-10 w-full cursor-not-allowed items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-400"
              >
                Coming Post-Launch
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section
        id="faq"
        className="border-t border-slate-200 bg-[#f8f9ff] py-16 lg:py-20"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions
          </h2>
          <div className="mt-10 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-slate-900"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={16}
                      className={`shrink-0 text-slate-400 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="border-t border-slate-100 px-5 py-4 text-sm leading-6 text-slate-600">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA + Footer */}
      <section className="bg-[#0F172A] py-14 text-white">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Stop finding out about downtime from users.
          </h2>
          <p className="mt-3 text-sm text-slate-400">
            Get set up in 60 seconds with real-time HTTP(S) checks and public
            status pages.
          </p>
          <Link
            to={isAuthenticated ? "/dashboard" : "/register"}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-[#4F46E5] px-6 text-sm font-semibold text-white hover:bg-[#4338CA]"
          >
            {isAuthenticated ? "Open Dashboard" : "Start Monitoring Free"}
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-800 bg-[#0F172A] py-8 text-xs text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-white">
            <Radio size={15} className="text-[#4F46E5]" />
            <span className="font-semibold">PingWatch</span>
          </div>
          <p>© {CURRENT_YEAR} PingWatch. Uptime Monitoring SaaS.</p>
        </div>
      </footer>
    </div>
  );
}
