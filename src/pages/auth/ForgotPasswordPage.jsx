import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Wrench, Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useNotification } from '../../context/NotificationContext';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { showToast } = useNotification();

  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(true);
    showToast('Password reset instructions sent to your email', 'success');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 animate-fadeIn">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-3">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <div className="w-11 h-11 rounded-xl bg-[#14213D] text-white flex items-center justify-center shadow-sm">
            <Wrench className="w-5 h-5 text-[#F59E0B]" />
          </div>
          <span className="text-2xl font-extrabold text-[#14213D] font-display">
            Quick<span className="text-[#2563EB]">-Fix</span>
          </span>
        </Link>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">Reset Your Password</h1>
        <p className="text-xs text-[#64748B]">Recover access to your Quick-Fix account securely</p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-lg shadow-[#14213D]/5 rounded-2xl border border-slate-200/90 sm:px-9 space-y-6">
          {sent ? (
            <div className="text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-[#16A34A] border border-emerald-200 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-extrabold text-[#0F172A]">Check Your Inbox</h2>
              <p className="text-xs text-[#64748B] leading-relaxed">
                We sent password recovery instructions to <strong className="text-[#0F172A]">{email}</strong>.
              </p>
              <Link
                to="/customer/login"
                className="inline-block py-2.5 px-6 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs rounded-xl shadow-sm transition"
              >
                Return to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-xs text-[#64748B] leading-relaxed">
                Enter the email address associated with your account and we will send you a secure password reset link.
              </p>
              <div>
                <label className="block text-[11px] font-bold text-[#0F172A] uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="user@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-sm rounded-xl shadow-md shadow-[#2563EB]/20 transition active:scale-[0.98]"
              >
                Send Reset Link
              </button>
            </form>
          )}

          <div className="text-center pt-2 border-t border-slate-100">
            <Link
              to="/customer/login"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
