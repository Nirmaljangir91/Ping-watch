import { Link } from "react-router-dom";
import { Activity, ShieldCheck, LockKeyhole } from "lucide-react";

import AuthShowcase from "./AuthShowcase";

const AuthLayout = ({ mode, children }) => {
  const isLogin = mode === "login";

  return (
    <main className="min-h-screen bg-[#f5f6fc] flex items-center justify-center p-3 sm:p-5 lg:p-8">
      <div className="w-full max-w-[1240px] overflow-hidden rounded-2xl bg-white shadow-[0_15px_50px_rgba(30,35,80,0.12)]">
        <div className="grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr]">
          {/* LEFT AUTH SECTION */}
          <section className="flex flex-col px-5 py-7 sm:px-9 sm:py-9 lg:px-14 lg:py-12">
            {/* BRAND */}
            <div className="flex items-center justify-between gap-3 mb-8 sm:mb-12">
              <Link to="/" className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-xl bg-[#5144e8] text-white flex items-center justify-center">
                  <Activity size={23} />
                </div>

                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    PingWatch
                  </h1>
                  <span className="text-[10px] text-violet-600 font-semibold">
                    V3.4 OPS
                  </span>
                </div>
              </Link>

              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                All Systems Operational
              </div>
            </div>

            {/* HEADING */}
            <div className="mb-6">
              <h2 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
                {isLogin ? "Mission Control Access" : "Create Your Account"}
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                {isLogin
                  ? "Welcome back to your observability console and automated incident runbooks."
                  : "Start monitoring your infrastructure and managing incidents with PingWatch."}
              </p>
            </div>

            {/* AUTH TABS */}
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#edf0ff] p-1 mb-6">
              <Link
                to="/login"
                className={`rounded-md py-2.5 text-center text-xs sm:text-sm font-medium transition ${
                  isLogin
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Sign In
              </Link>

              <Link
                to="/register"
                className={`rounded-md py-2.5 text-center text-xs sm:text-sm font-medium transition ${
                  !isLogin
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Create Account
              </Link>
            </div>

            {/* FORM */}
            <div className="flex-1">{children}</div>

            {/* FOOTER */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 text-[10px] text-slate-500">
              <span>© 2026 PingWatch. All rights reserved.</span>

              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <LockKeyhole size={11} />
                  SOC2 Type II
                </span>

                <span className="flex items-center gap-1">
                  <ShieldCheck size={11} />
                  256-bit AES
                </span>
              </div>
            </div>
          </section>

          {/* RIGHT SHOWCASE */}
          <div className="hidden md:block">
  <AuthShowcase />
</div>
        </div>
      </div>
    </main>
  );
};

export default AuthLayout;
