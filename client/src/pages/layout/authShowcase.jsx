
import {
  Activity,
  CheckCircle2,
  Globe2,
  ShieldCheck,
  Zap,
} from 'lucide-react';

const AuthShowcase = () => {
  return (
    <aside className="relative min-h-[340px] md:min-h-full overflow-hidden bg-gradient-to-br from-[#5043ed] via-[#4938df] to-[#3828bd] p-5 sm:p-8 lg:p-10 text-white">

      {/* Background decoration */}
      <div className="absolute -top-20 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />

      <div className="absolute bottom-0 -left-16 h-64 w-64 rounded-full bg-violet-300/20 blur-3xl" />

      <div className="relative z-10 flex h-full flex-col justify-between gap-8">

        {/* Status */}
        <div className="flex items-center justify-between">

          <div className="rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-semibold tracking-wide">
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-green-400" />
            99.99% SLA MONITORING
          </div>

          <Activity size={19} className="text-white/60" />

        </div>

        {/* Monitoring card */}
        <div className="space-y-4">

          <div className="rounded-xl border border-white/10 bg-white/10 p-4 backdrop-blur-md shadow-xl">

            <div className="flex items-center justify-between gap-3">

              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-emerald-400/20 p-2">
                  <Activity size={19} className="text-emerald-300" />
                </div>

                <div>
                  <h3 className="text-sm font-semibold">
                    Main Production API
                  </h3>

                  <p className="text-[10px] text-white/60">
                    https://api.production.internal/v2
                  </p>
                </div>
              </div>

              <span className="rounded-md bg-emerald-400/20 px-2 py-1 text-[10px] text-emerald-200">
                100%
              </span>

            </div>

            <div className="mt-6 flex h-12 items-end gap-1.5">

              {[35, 55, 42, 70, 48, 85, 60, 75, 52, 90, 65, 80, 45, 72, 95, 60, 78, 50, 88, 68].map((height, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t-sm bg-emerald-300/90"
                  style={{ height: `${height}%` }}
                />
              ))}

            </div>

            <div className="mt-2 flex justify-between text-[9px] text-white/50">
              <span>1h window</span>
              <span>Zero Drops</span>
            </div>

          </div>

          {/* Notification */}
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/10 p-3 backdrop-blur-md">

            <CheckCircle2 size={19} className="shrink-0 text-emerald-300" />

            <div>
              <p className="text-xs font-semibold">
                PagerDuty Escalation Cleared
              </p>
              <p className="mt-1 text-[10px] text-white/60">
                Pool latency normalized
              </p>
            </div>

          </div>

          {/* Testimonial */}
          <div className="rounded-xl border border-white/10 bg-white/10 p-4 backdrop-blur-md">

            <div className="mb-3 flex gap-1 text-amber-300">
              {'★★★★★'.split('').map((star, i) => (
                <span key={i}>{star}</span>
              ))}
            </div>

            <p className="text-xs italic leading-6 text-white/90">
              "PingWatch caught a silent database connection pool leak in 3 minutes before our users noticed it."
            </p>

            <div className="mt-4 flex items-center gap-3">

              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
                <Globe2 size={17} />
              </div>

              <div>
                <p className="text-xs font-semibold">Alex Chen</p>
                <p className="text-[10px] text-white/60">
                  Head of SRE at HyperScale Labs
                </p>
              </div>

            </div>

          </div>

        </div>

        {/* Bottom stats */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">

          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-white/15 p-2">
              <Zap size={18} />
            </div>

            <div>
              <p className="text-lg font-bold">1.4B+</p>
              <p className="text-[10px] text-white/60">
                Probes Daily
              </p>
            </div>
          </div>

          <div className="text-right text-[10px] text-white/60">
            <p>GLOBAL COVERAGE</p>
            <p className="mt-1 font-semibold text-white">
              8 Global Edge PoPs
            </p>
          </div>

        </div>

      </div>
    </aside>
  );
};

export default AuthShowcase;
