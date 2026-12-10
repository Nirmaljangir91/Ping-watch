import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, AlertCircle, ArrowRight } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import AuthLayout from '../pages/layout/authlayout';
import PasswordInput from '../pages/layout/passwordInput';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [remember, setRemember] = useState(true);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(formData);

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Invalid email or password. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout mode="login">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Error */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />

            <div className="flex-1">
              <p className="text-xs font-semibold">Sign in failed</p>
              <p className="mt-1 text-[11px] leading-5">{error}</p>
            </div>

            <button
              type="button"
              onClick={() => setError("")}
              className="text-red-500"
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        )}

        {/* Social login (Post-launch) */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled
            title="Post-launch: GitHub SSO"
            className="flex cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-slate-200 bg-[#f5f6fc] px-2 py-3 text-xs font-medium text-slate-400"
          >
            <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
            </svg>
            GitHub SSO
          </button>

          <button
            type="button"
            disabled
            title="Post-launch: Google Identity"
            className="flex cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-slate-200 bg-[#f5f6fc] px-2 py-3 text-xs font-medium text-slate-400"
          >
            <span className="text-sm font-bold text-slate-400">G</span>
            Google Identity
          </button>
        </div>

        <div className="flex items-center gap-3 py-1">
          <div className="h-px flex-1 bg-slate-200" />

          <span className="text-[9px] font-semibold tracking-wider text-slate-400">
            OR SIGN IN WITH CORPORATE CREDENTIALS
          </span>

          <div className="h-px flex-1 bg-slate-200" />
        </div>

        {/* Email */}
        <div className="space-y-2">
          <label htmlFor="email" className="text-xs font-medium text-slate-800">
            Work Email
          </label>

          <div className="relative">
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="alex.chen@startup.io"
              autoComplete="email"
              required
              className="w-full rounded-lg border border-slate-200 bg-[#f2f4ff] px-4 py-3 pr-11 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />

            <Mail
              size={17}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>
        </div>

        {/* Password */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="text-xs font-medium text-slate-800"
            >
              Password
            </label>

            <button
              type="button"
              disabled
              title="Post-launch: Password reset via email"
              className="cursor-not-allowed text-[10px] font-medium text-slate-400"
            >
              Forgot password?
            </button>
          </div>

          <PasswordInput
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Enter your password"
          />
        </div>

        {/* Remember me */}
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-4 w-4 accent-violet-600"
          />
          Keep me signed in
        </label>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#5145e9] to-[#5948e9] py-3.5 text-sm font-semibold text-white shadow-md shadow-violet-200 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Authenticating..." : "Sign In to Dashboard"}

          {!loading && <ArrowRight size={17} />}
        </button>

        {/* Register link */}
        <p className="pt-4 text-center text-xs text-slate-500">
          Don't have an account?{" "}
          <Link
            to="/register"
            className="font-semibold text-violet-600 hover:underline"
          >
            Sign up free
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default Login;
