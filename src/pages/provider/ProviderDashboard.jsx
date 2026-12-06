import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Wrench,
  CheckCircle2,
  Clock,
  IndianRupee,
  ArrowRight,
  ShieldCheck,
  MapPin,
  Navigation,
  Calendar,
  Compass,
  Briefcase,
  Bell,
  ChevronRight,
  Sliders,
  TrendingUp,
} from 'lucide-react';
import ProviderPortalNav from '../../components/provider/ProviderPortalNav';
import Footer from '../../components/common/Footer';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { StatCard } from '../../components/ui/UiPrimitives';
import { providerApi } from '../../api/providerApi';
import { bookingApi } from '../../api/bookingApi';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

export default function ProviderDashboard() {
  const { user, updateUser } = useAuth();
  const [isAvailable, setIsAvailable] = useState(user?.availability === 'AVAILABLE_NOW');
  const [stats, setStats] = useState({
    todaysJobs: 0,
    pendingRequests: 0,
    completedJobs: 0,
    todaysEarnings: 0,
  });
  const [requests, setRequests] = useState([]);
  const [activeJob, setActiveJob] = useState(null);
  const [loading, setLoading] = useState(true);

  const { showToast } = useNotification();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user?.providerUniqueId) {
      setLoading(false);
      return;
    }
    setIsAvailable(user.availability === 'AVAILABLE_NOW');

    bookingApi.getProviderBookings(user.providerUniqueId)
      .catch(() => [])
      .then((bookings) => {
        const safeBookings = Array.isArray(bookings) ? bookings : [];
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const statusOf = (booking) => String(booking.status || '').toUpperCase();
        const incoming = safeBookings.filter((b) =>
          ['WAITING_FOR_PROVIDER', 'WAITING_ACCEPTANCE', 'PROVIDER_SELECTED', 'PENDING'].includes(statusOf(b))
        );
        setRequests(incoming);
        const active = safeBookings.find((b) =>
          ['PROVIDER_ACCEPTED', 'CONFIRMED', 'PROVIDER_EN_ROUTE', 'IN_PROGRESS'].includes(statusOf(b))
        );
        setActiveJob(active || null);
        const completed = safeBookings.filter((b) => statusOf(b) === 'COMPLETED');
        const todaysJobs = safeBookings.filter((b) => b.bookingDate === today && statusOf(b) !== 'CUSTOMER_CANCELLED' && statusOf(b) !== 'PROVIDER_REJECTED');
        const todaysCompleted = completed.filter((b) => b.bookingDate === today);
        setStats({
          todaysJobs: todaysJobs.length,
          pendingRequests: incoming.length,
          completedJobs: completed.length,
          todaysEarnings: todaysCompleted.reduce((sum, b) => sum + (Number(b.totalAmount ?? b.totalPrice) || 0), 0),
        });
      })
      .finally(() => setLoading(false));
  }, [user?.providerUniqueId]);

  const toggleAvailability = async () => {
    const nextState = !isAvailable;
    const nextValue = nextState ? 'AVAILABLE_NOW' : 'OFFLINE';
    setIsAvailable(nextState);
    try {
      await providerApi.updateAvailability(user.providerUniqueId || user.id, nextValue);
      updateUser?.({ availability: nextValue });
      showToast(
        `Status updated: ${nextState ? 'ONLINE (Accepting Requests)' : 'OFFLINE (Paused)'}`,
        nextState ? 'success' : 'info'
      );
    } catch {
      setIsAvailable(!nextState);
      showToast('Could not update availability. Try again.', 'error');
    }
  };

  const handleAcceptRequest = async (reqId) => {
    try {
      const accepted = await bookingApi.acceptBooking(reqId);
      setRequests((current) => current.filter((request) => request.bookingUniqueId !== reqId));
      setActiveJob(accepted);
      setStats((current) => ({ ...current, pendingRequests: Math.max(0, current.pendingRequests - 1) }));
      showToast('Booking accepted! Customer notified.', 'success');
      navigate(`/provider/active-service/${reqId}`);
    } catch {
      showToast('Failed to accept booking. Please try again.', 'error');
    }
  };

  const providerDisplayName = user?.providerName || user?.name || 'Service Partner';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <ProviderPortalNav />

      {/* Partner Top Bar */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight">
                {providerDisplayName}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-[#16A34A] border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5" /> Verified Partner
              </span>
            </div>
            <p className="text-xs text-[#64748B]">
              Manage incoming dispatch requests, active visits, and daily payouts
            </p>
          </div>

          {/* Availability Toggle */}
          <button
            type="button"
            onClick={toggleAvailability}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border transition self-start sm:self-auto ${
              isAvailable
                ? 'bg-emerald-50 border-emerald-200 text-[#16A34A]'
                : 'bg-[#F8FAFC] border-slate-200 text-[#64748B]'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isAvailable ? 'bg-[#16A34A] animate-pulse' : 'bg-slate-400'
              }`}
            />
            <div className="text-left">
              <span className="block text-[10px] font-bold uppercase tracking-wider leading-none">
                Dispatch Status
              </span>
              <span className="block text-xs font-extrabold mt-0.5">
                {isAvailable ? 'Online & Available' : 'Offline / Paused'}
              </span>
            </div>
            <span
              className={`ml-2 w-10 h-5 rounded-full p-0.5 transition ${
                isAvailable ? 'bg-[#16A34A]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  isAvailable ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        </div>
      </section>

      <main className="container mx-auto max-w-6xl px-4 lg:px-8 py-8 flex-1 space-y-8 animate-fadeIn">
        {/* KPI Row */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Today's Earnings"
            value={`₹${(Number(stats.todaysEarnings) || 0).toLocaleString('en-IN')}`}
            hint="Verified service settlements"
            icon={IndianRupee}
            accent="green"
            onClick={() => navigate('/provider/history')}
          />
          <StatCard
            label="Pending Requests"
            value={stats.pendingRequests ?? requests.length}
            hint="Awaiting your response"
            icon={Clock}
            accent="amber"
            onClick={() => navigate('/provider/booking-requests')}
          />
          <StatCard
            label="Today's Scheduled"
            value={stats.todaysJobs ?? 0}
            hint="Confirmed appointments"
            icon={Calendar}
            accent="blue"
            onClick={() => navigate('/provider/active-service')}
          />
          <StatCard
            label="Completed Jobs"
            value={stats.completedJobs || 0}
            hint="Lifetime customer completions"
            icon={CheckCircle2}
            accent="navy"
            onClick={() => navigate('/provider/history')}
          />
        </section>

        {/* Active Job Banner */}
        {activeJob && (
          <section className="bg-[#14213D] text-white rounded-2xl p-6 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative overflow-hidden">
            <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none" />
            <div className="space-y-1.5 relative z-10">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#F59E0B]">
                  Active Job In Queue
                </span>
                <StatusBadge status={activeJob.status} />
              </div>
              <h2 className="text-xl font-extrabold">{activeJob.serviceName || 'Customer Service'}</h2>
              <p className="text-xs text-slate-300 flex flex-wrap items-center gap-3">
                <span>Customer: {activeJob.customerName || 'Verified Customer'}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#F59E0B]" /> {activeJob.customerAddress}
                </span>
              </p>
            </div>

            <Link
              to={`/provider/active-service/${activeJob.bookingUniqueId}`}
              className="relative z-10 px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-2 self-start lg:self-auto shrink-0 transition"
            >
              <Navigation className="w-4 h-4" /> Open Live Execution <ArrowRight className="w-4 h-4" />
            </Link>
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Incoming Queue (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#0F172A]">Incoming Booking Requests</h2>
              <Link to="/provider/booking-requests" className="text-xs font-bold text-[#2563EB] hover:underline">
                View all →
              </Link>
            </div>

            {loading ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-[#64748B]">
                Loading incoming queue...
              </div>
            ) : requests.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No pending requests right now"
                description="Stay online and ensure your coverage area & services are up to date to receive bookings."
                actionLabel="Explore Eligible Services"
                onAction={() => navigate('/provider/services/discover')}
              />
            ) : (
              <div className="space-y-4">
                {requests.slice(0, 4).map((req) => (
                  <div
                    key={req.bookingUniqueId}
                    className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-mono font-bold text-[#2563EB]">
                          #{req.bookingUniqueId}
                        </span>
                        <h3 className="text-base font-extrabold text-[#0F172A]">{req.serviceName}</h3>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          Customer: <strong className="text-[#0F172A]">{req.customerName || 'Customer'}</strong>
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold uppercase text-[#64748B] block">Est. Fare</span>
                        <span className="text-lg font-extrabold text-[#16A34A] tabular-nums">
                          ₹{req.totalPrice || 400}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#64748B] bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/60">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#2563EB]" /> {req.bookingDate} • {req.bookingTime}
                      </span>
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#F59E0B]" /> {req.customerAddress}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleAcceptRequest(req.bookingUniqueId)}
                        className="flex-1 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold transition"
                      >
                        Accept Request
                      </button>
                      <Link
                        to="/provider/booking-requests"
                        className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#0F172A] hover:bg-[#F8FAFC]"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Partner Shortcuts & Earnings (5 Cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#16A34A]" /> Partner Operations
                </h2>
                <span className="text-[11px] font-bold text-[#64748B]">Quick Actions</span>
              </div>

              <div className="divide-y divide-slate-100">
                {[
                  {
                    title: 'Discover & Apply for Services',
                    sub: 'Read guidance checklists & expand categories',
                    to: '/provider/services/discover',
                    icon: Compass,
                  },
                  {
                    title: 'Manage Weekly Working Hours',
                    sub: 'Customize active shift days & time windows',
                    to: '/provider/availability',
                    icon: Sliders,
                  },
                  {
                    title: 'My Approved Services',
                    sub: 'Track active & pending authorizations',
                    to: '/provider/services',
                    icon: Wrench,
                  },
                  {
                    title: 'Alerts & Notifications',
                    sub: 'Recent requests & settlement logs',
                    to: '/provider/notifications',
                    icon: Bell,
                  },
                ].map((action) => (
                  <Link
                    key={action.to}
                    to={action.to}
                    className="flex items-center gap-3 py-3.5 hover:bg-[#F8FAFC] px-2 rounded-xl transition group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                      <action.icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-extrabold text-[#0F172A] group-hover:text-[#2563EB] transition">
                        {action.title}
                      </p>
                      <p className="text-[11px] text-[#64748B] truncate">{action.sub}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#64748B]" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
