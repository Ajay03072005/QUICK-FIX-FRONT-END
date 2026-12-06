import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Wrench,
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  MapPin,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/authApi';
import { useNotification } from '../../context/NotificationContext';

export default function LoginPage() {
  const location = useLocation();
  const role = location.pathname.startsWith('/provider/') ? 'PROVIDER' : 'CUSTOMER';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const { showToast } = useNotification();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await authApi.login({ email, password, role });
      login(data.role, data.user, data.token);
      showToast(`Signed in successfully as ${data.role}`, 'success');
      if (data.role === 'PROVIDER') {
        navigate('/provider/dashboard');
      } else if (data.role === 'ADMIN') {
        navigate('/admin');
      } else if (data.role === 'SUPPORT') {
        navigate('/support');
      } else {
        navigate('/customer/dashboard');
      }
    } catch (err) {
      showToast(err.message || 'Login failed. Please check your credentials.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-[44%] bg-[#14213D] text-white p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#F59E0B]/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#2563EB] flex items-center justify-center shadow-md">
              <Wrench className="w-5 h-5 text-[#F59E0B]" />
            </div>
            <div>
              <span className="text-2xl font-extrabold tracking-tight font-display">
                Quick<span className="text-[#60A5FA]">-Fix</span>
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                Service Marketplace
              </span>
            </div>
          </Link>
        </div>

        <div className="relative z-10 space-y-6 max-w-md my-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-[#F59E0B]">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            {role === 'PROVIDER' ? 'Service Partner Console' : 'Trusted Home Services'}
          </span>

          <h1 className="text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight">
            {role === 'PROVIDER'
              ? 'Manage jobs, route arrivals, and grow daily earnings.'
              : 'Book background-verified technicians in under 60 seconds.'}
          </h1>

          <p className="text-sm text-slate-300 leading-relaxed">
            {role === 'PROVIDER'
              ? 'Receive instant nearby dispatch requests, inspect service scopes, and track verified settlements.'
              : 'Authoritative transparent pricing, nearby specialist matching, and real-time doorstep tracking.'}
          </p>

          <div className="space-y-3 pt-2">
            {[
              { icon: MapPin, text: 'Live technician GPS & arrival ETA sharing' },
              { icon: Clock, text: 'Same-day & flexible slot scheduling' },
              { icon: CheckCircle2, text: '30-day workmanship warranty on all jobs' },
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 text-xs font-medium text-slate-200">
                <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-[#60A5FA] shrink-0">
                  <item.icon className="w-4 h-4" />
                </div>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          © {new Date().getFullYear()} Quick-Fix Marketplace • Secure JWT Session
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex flex-col justify-center px-4 py-10 sm:px-8 lg:px-14 animate-fadeIn">
        <div className="w-full max-w-md mx-auto space-y-6">
          {/* Mobile Brand Header */}
          <div className="lg:hidden text-center space-y-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#14213D] text-white flex items-center justify-center shadow-sm">
                <Wrench className="w-5 h-5 text-[#F59E0B]" />
              </div>
              <span className="text-2xl font-extrabold text-[#14213D] font-display">
                Quick<span className="text-[#2563EB]">-Fix</span>
              </span>
            </Link>
          </div>

          {/* Role Switcher */}
          <div className="bg-slate-200/70 p-1 rounded-xl grid grid-cols-2 gap-1">
            <Link
              to="/customer/login"
              className={`py-2 text-center text-xs font-bold rounded-lg transition ${
                role === 'CUSTOMER'
                  ? 'bg-white text-[#14213D] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Customer Login
            </Link>
            <Link
              to="/provider/login"
              className={`py-2 text-center text-xs font-bold rounded-lg transition ${
                role === 'PROVIDER'
                  ? 'bg-white text-[#14213D] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Provider Login
            </Link>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/90 shadow-lg shadow-[#14213D]/5 space-y-6">
            <div>
              <h2 className="text-2xl font-extrabold text-[#0F172A]">
                {role === 'PROVIDER' ? 'Partner Sign In' : 'Welcome Back'}
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                {role === 'PROVIDER'
                  ? 'Access your Quick-Fix technician workspace'
                  : 'Sign in to manage bookings, live tracking, and addresses'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-[#0F172A] uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder={role === 'CUSTOMER' ? 'ajay.ram@example.com' : 'kumar.services@example.com'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm text-[#0F172A] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-[11px] font-bold text-[#0F172A] uppercase tracking-wider">
                    Password
                  </label>
                  <Link to="/forgot-password" className="text-xs font-semibold text-[#2563EB] hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-11 py-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm text-[#0F172A] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-md shadow-[#2563EB]/20 transition active:scale-[0.98] flex items-center justify-center gap-2"
              >
                {loading ? 'Signing in...' : `Sign In as ${role === 'PROVIDER' ? 'Provider' : 'Customer'}`}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 text-center text-xs text-[#64748B]">
              Don't have an account yet?{' '}
              <Link
                to={role === 'PROVIDER' ? '/provider/register' : '/customer/register'}
                className="font-bold text-[#2563EB] hover:underline"
              >
                Create {role === 'PROVIDER' ? 'Partner' : 'Customer'} Account
              </Link>
            </div>
          </div>

          <div className="text-center">
            <Link to="/" className="text-xs font-semibold text-[#64748B] hover:text-[#14213D]">
              ← Return to Quick-Fix Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
