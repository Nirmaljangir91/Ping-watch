
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, UserRound, Mail, ArrowRight, ShieldCheck } from 'lucide-react';

import { useAuth } from '../context/AuthContext'
import AuthLayout from '../pages/layout/authlayout';
import PasswordInput from '../pages/layout/passwordInput';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordStrength = useMemo(() => {
    const pw = formData.password || '';
    if (!pw) return { score: 0, label: 'Enter a password', color: 'bg-slate-200', text: 'text-slate-400' };
    let score = 0;
    if (pw.length >= 8) score += 1;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
    if (/[0-9]/.test(pw)) score += 1;
    if (/[^A-Za-z0-9]/.test(pw)) score += 1;
    if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-[#DC2626]', text: 'text-[#DC2626]' };
    if (score === 2) return { score: 2, label: 'Fair', color: 'bg-[#D97706]', text: 'text-[#D97706]' };
    if (score === 3) return { score: 3, label: 'Good', color: 'bg-[#4F46E5]', text: 'text-[#4F46E5]' };
    return { score: 4, label: 'Good (High Resilience)', color: 'bg-[#16A34A]', text: 'text-[#15803D]' };
  }, [formData.password]);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    setLoading(true);

    try {
      const { confirmPassword, ...registerData } = formData;

      await register(registerData);

      navigate('/login', {
        replace: true,
        state: {
          message: 'Account created successfully. Please sign in.',
        },
      });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to create your account. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout mode="register">

      <form onSubmit={handleSubmit} className="space-y-4">

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <p className="text-xs">{error}</p>
          </div>
        )}

        {/* Full name */}
        <div className="space-y-2">
          <label
            htmlFor="name"
            className="text-xs font-medium text-slate-800"
          >
            Full Name
          </label>

          <div className="relative">
            <input
              id="name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              placeholder="Alex Chen"
              autoComplete="name"
              required
              className="w-full rounded-lg border border-slate-200 bg-[#f2f4ff] px-4 py-3 pr-11 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />

            <UserRound
              size={17}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>
        </div>

        {/* Email */}
        <div className="space-y-2">
          <label
            htmlFor="email"
            className="text-xs font-medium text-slate-800"
          >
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
              className="w-full rounded-lg border border-slate-200 bg-[#f2f4ff] px-4 py-3 pr-11 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />

            <Mail
              size={17}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>
        </div>

        {/* Password */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-slate-800">
            Password
          </label>

          <PasswordInput
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Create a strong password"
          />

          {/* Password Strength Meter (Stitch Authentication) */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-500">Password Entropy</span>
              <span className={`inline-flex items-center gap-1 font-semibold ${passwordStrength.text}`}>
                {passwordStrength.score >= 3 && <ShieldCheck size={12} />}
                {passwordStrength.label}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className={`h-1.5 rounded-full transition-colors ${
                    passwordStrength.score >= level ? passwordStrength.color : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>
            <p className="text-[10px] text-slate-400">
              At least 8 characters with numbers &amp; symbols
            </p>
          </div>
        </div>

        {/* Confirm password */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-slate-800">
            Confirm Password
          </label>

          <PasswordInput
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="Confirm your password"
          />
        </div>

        {/* Terms */}
        <p className="text-[11px] leading-5 text-slate-500">
          By creating an account, you agree to PingWatch&apos;s Terms of Service and Privacy Policy.
        </p>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#5145e9] to-[#5948e9] py-3.5 text-sm font-semibold text-white shadow-md shadow-violet-200 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
        >
          {loading ? 'Creating Account...' : 'Create PingWatch Account'}

          {!loading && <ArrowRight size={17} />}
        </button>

        <p className="pt-2 text-center text-xs text-slate-500">
          Already have an account?{' '}

          <Link
            to="/login"
            className="font-semibold text-violet-600 hover:underline"
          >
            Sign in
          </Link>
        </p>

      </form>

    </AuthLayout>
  );
};

export default Register;
