import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Wrench,
  Mail,
  Lock,
  User,
  Phone,
  MapPin,
  Briefcase,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  Award,
  CheckCircle2,
} from 'lucide-react';
import { authApi } from '../../api/authApi';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

export default function RegisterPage() {
  const location = useLocation();
  const role = location.pathname.startsWith('/provider/') ? 'PROVIDER' : 'CUSTOMER';
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    address: '',
    services: 'AC Repair',
    experienceYears: '5',
    idProof: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const { showToast } = useNotification();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (role === 'CUSTOMER') {
        const res = await authApi.registerCustomer(formData);
        login('CUSTOMER', res.user, res.token);
        showToast('Customer account created successfully!', 'success');
        navigate('/customer/dashboard');
      } else {
        const res = await authApi.registerProvider(formData);
        login('PROVIDER', res.user, res.token);
        showToast('Provider profile submitted! Welcome to Quick-Fix Partner.', 'success');
        navigate('/provider/dashboard');
      }
    } catch (err) {
      showToast(err.message || 'Registration failed. Please verify your details.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-[40%] bg-[#14213D] text-white p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#F59E0B]/10 blur-3xl pointer-events-none" />

        <Link to="/" className="relative z-10 inline-flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#2563EB] flex items-center justify-center shadow-md">
            <Wrench className="w-5 h-5 text-[#F59E0B]" />
          </div>
          <div>
            <span className="text-2xl font-extrabold tracking-tight font-display">
              Quick<span className="text-[#60A5FA]">-Fix</span>
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Verified Local Network
            </span>
          </div>
        </Link>

        <div className="relative z-10 space-y-6 my-auto max-w-sm">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-[#F59E0B]">
            <Award className="w-4 h-4" />
            {role === 'PROVIDER' ? 'Partner Onboarding' : 'Customer Membership'}
          </span>

          <h1 className="text-3xl font-extrabold leading-tight">
            {role === 'PROVIDER'
              ? 'Join verified service specialists across your city.'
              : 'Get started with trusted doorstep home care.'}
          </h1>

          <div className="space-y-3">
            {[
              role === 'PROVIDER'
                ? 'Transparent per-job payouts & ledger visibility'
                : 'Upfront rates calculated before confirmation',
              role === 'PROVIDER'
                ? 'Guided service checklists & flexible weekly schedules'
                : 'Choose preferred nearby pros with verified ratings',
              'Dedicated 24/7 booking & support assistance',
            ].map((text, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-200 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-[#16A34A]" /> Protected by Quick-Fix Identity Verification
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex flex-col justify-center px-4 py-10 sm:px-8 lg:px-12 animate-fadeIn">
        <div className="w-full max-w-xl mx-auto space-y-5">
          <div className="lg:hidden text-center">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#14213D] text-white flex items-center justify-center">
                <Wrench className="w-5 h-5 text-[#F59E0B]" />
              </div>
              <span className="text-2xl font-extrabold text-[#14213D] font-display">
                Quick<span className="text-[#2563EB]">-Fix</span>
              </span>
            </Link>
          </div>

          <div className="bg-slate-200/70 p-1 rounded-xl grid grid-cols-2 gap-1 max-w-sm mx-auto">
            <Link
              to="/customer/register"
              className={`py-2 text-center text-xs font-bold rounded-lg transition ${
                role === 'CUSTOMER'
                  ? 'bg-white text-[#14213D] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Book Services
            </Link>
            <Link
              to="/provider/register"
              className={`py-2 text-center text-xs font-bold rounded-lg transition ${
                role === 'PROVIDER'
                  ? 'bg-white text-[#14213D] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Join as Provider
            </Link>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/90 shadow-lg shadow-[#14213D]/5 space-y-6">
            <div>
              <h2 className="text-2xl font-extrabold text-[#0F172A]">
                {role === 'PROVIDER' ? 'Partner Registration' : 'Create Your Account'}
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                {role === 'PROVIDER'
                  ? 'Set up your technician profile to receive nearby job requests'
                  : 'Book verified home services with transparent pricing'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-[#0F172A] uppercase tracking-wider mb-1.5">
                    {role === 'CUSTOMER' ? 'Full Name' : 'Business / Provider Name'}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder={role === 'CUSTOMER' ? 'Ajay Ram' : 'Kumar AC & Electrical'}
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#0F172A] uppercase tracking-wider mb-1.5">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#0F172A] uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Min. 6 characters"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full pl-10 pr-10 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A]"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {role === 'PROVIDER' && (
                <div className="space-y-4 pt-3 border-t border-slate-100">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-[#0F172A] uppercase tracking-wider mb-1.5">
                        Primary Specialty
                      </label>
                      <div className="relative">
                        <Briefcase className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <select
                          value={formData.services}
                          onChange={(e) => setFormData({ ...formData, services: e.target.value })}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        >
                          <option value="AC Repair">AC Repair & Servicing</option>
                          <option value="Electrical">Electrical & Wiring</option>
                          <option value="Plumbing">Plumbing & Leaks</option>
                          <option value="Cleaning">Deep Cleaning</option>
                          <option value="Carpentry">Carpentry</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#0F172A] uppercase tracking-wider mb-1.5">
                        Years of Experience
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="50"
                        value={formData.experienceYears}
                        onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value })}
                        className="w-full px-4 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#0F172A] uppercase tracking-wider mb-1.5">
                      Workshop / Service Base Address
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="e.g. Gandhipuram, Coimbatore"
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-md shadow-[#2563EB]/20 transition active:scale-[0.98] flex items-center justify-center gap-2 mt-2"
              >
                {loading
                  ? 'Creating Account...'
                  : `Create ${role === 'PROVIDER' ? 'Provider' : 'Customer'} Account`}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 text-center text-xs text-[#64748B]">
              Already have an account?{' '}
              <Link
                to={role === 'PROVIDER' ? '/provider/login' : '/customer/login'}
                className="font-bold text-[#2563EB] hover:underline"
              >
                Sign In here
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
