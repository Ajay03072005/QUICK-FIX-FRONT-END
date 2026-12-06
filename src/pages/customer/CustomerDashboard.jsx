import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Calendar,
  Clock,
  ArrowRight,
  ShieldCheck,
  Navigation,
  Star,
  Home,
  Sparkles,
} from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import StatusBadge from '../../components/common/StatusBadge';
import { CardSkeleton } from '../../components/common/SkeletonLoader';
import { StatCard } from '../../components/ui/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import { serviceApi } from '../../api/serviceApi';
import { bookingApi } from '../../api/bookingApi';
import { customerApi } from '../../api/customerApi';
import { useBooking } from '../../context/BookingContext';
import { getServiceVisual, getPricingModelMeta } from '../../utils/serviceVisuals';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const { updateDraft } = useBooking();
  const [recentBookings, setRecentBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [addressCount, setAddressCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingServices, setLoadingServices] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    serviceApi
      .getAllServices()
      .then((data) => setServices(Array.isArray(data) ? data : []))
      .catch(() => setServices([]))
      .finally(() => setLoadingServices(false));

    if (!user?.customerUniqueId) return;
    bookingApi
      .getCustomerBookings(user.customerUniqueId)
      .then((bookings) => setRecentBookings(Array.isArray(bookings) ? bookings : []))
      .catch(() => setRecentBookings([]));
    customerApi
      .getSavedAddresses(user.customerUniqueId)
      .then((addresses) => setAddressCount(Array.isArray(addresses) ? addresses.length : 0))
      .catch(() => setAddressCount(0));
  }, [user?.customerUniqueId]);

  const activeStatuses = [
    'PROVIDER_SELECTED',
    'WAITING_FOR_PROVIDER',
    'WAITING_ACCEPTANCE',
    'PROVIDER_ACCEPTED',
    'CONFIRMED',
    'ACCEPTED',
    'PROVIDER_EN_ROUTE',
    'IN_PROGRESS',
    'SERVICE_STARTED',
  ];

  const validBookings = recentBookings.filter((booking) => {
    const status = String(booking.status || '').toUpperCase();
    if (status === 'DRAFT') return false;
    const hasProvider = Boolean(booking.providerId || booking.providerName || booking.providerUniqueId);
    if (!hasProvider && status === 'PENDING') return false;
    return true;
  });

  const activeBookings = validBookings.filter((booking) =>
    activeStatuses.includes(String(booking.status || '').toUpperCase())
  );

  const completedCount = validBookings.filter(
    (b) => String(b.status || '').toUpperCase() === 'COMPLETED'
  ).length;

  const activeBooking =
    [...activeBookings].sort((a, b) => {
      const first = new Date(`${a.bookingDate || ''}T${a.bookingTime || '23:59:59'}`).getTime();
      const second = new Date(`${b.bookingDate || ''}T${b.bookingTime || '23:59:59'}`).getTime();
      return first - second;
    })[0] || null;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/services?search=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      navigate('/services');
    }
  };

  const handleBookService = (srv) => {
    updateDraft({
      service: srv,
      serviceCharge: srv.startingPrice || 0,
      bookingUniqueId: undefined,
      provider: null,
      distanceKm: undefined,
      distanceCharge: undefined,
    });
    navigate(`/services/${srv.uniqueId}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 space-y-8 animate-fadeIn">
        {/* Welcome Hero Card */}
        <section className="bg-[#14213D] text-white p-7 sm:p-9 rounded-3xl shadow-xl relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none" />
          <div className="max-w-2xl space-y-4 relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-[#F59E0B]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" /> Customer Hub
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Welcome back, {user?.name?.split(' ')[0] || user?.firstName || 'Friend'}
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm">
              Book verified professionals with upfront rates or track your upcoming appointments live.
            </p>

            <form onSubmit={handleSearchSubmit} className="relative pt-1 flex items-center bg-white p-1.5 rounded-2xl shadow-lg">
              <Search className="w-4 h-4 text-[#64748B] ml-3 shrink-0" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search AC repair, electrician, plumbing, deep cleaning..."
                className="w-full py-2.5 px-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs rounded-xl transition shrink-0"
              >
                Explore
              </button>
            </form>
          </div>
        </section>

        {/* KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Active Bookings"
            value={activeBookings.length}
            hint="In progress or scheduled"
            icon={Clock}
            accent="blue"
            onClick={() => navigate('/customer/bookings')}
          />
          <StatCard
            label="Completed Jobs"
            value={completedCount}
            hint="Verified past services"
            icon={Calendar}
            accent="green"
            onClick={() => navigate('/customer/bookings')}
          />
          <StatCard
            label="Saved Addresses"
            value={addressCount}
            hint="Home, office & quick stops"
            icon={Home}
            accent="amber"
            onClick={() => navigate('/customer/addresses')}
          />
          <StatCard
            label="Reviews & Profile"
            value="Manage"
            hint="Ratings & account preferences"
            icon={Star}
            accent="navy"
            onClick={() => navigate('/customer/profile')}
          />
        </section>

        {/* Active Booking Tracker Spotlight */}
        {activeBooking && (
          <section className="bg-white border border-[#2563EB]/30 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0">
                <Navigation className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                    Active Appointment
                  </span>
                  <StatusBadge status={activeBooking.status} />
                </div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                  {activeBooking.serviceName || 'Home Service'}
                </h2>
                <p className="text-xs text-[#64748B] flex flex-wrap items-center gap-3">
                  <span>Pro: <strong className="text-[#0F172A]">{activeBooking.providerName || 'Assigned Specialist'}</strong></span>
                  <span>•</span>
                  <span>{activeBooking.bookingDate} at {activeBooking.bookingTime}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                to={`/customer/bookings/${activeBooking.bookingUniqueId}/track`}
                className="px-5 py-2.5 bg-[#14213D] hover:bg-[#1E3A8A] text-white text-xs font-bold rounded-xl transition inline-flex items-center gap-1.5"
              >
                Track Live <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        )}

        {/* Quick Shortcuts Row */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {[
            { label: 'New Service Booking', to: '/customer/find-service', icon: Sparkles },
            { label: 'Find Nearby on Map', to: '/find-nearby', icon: MapPin },
            { label: 'My Booking History', to: '/customer/bookings', icon: Calendar },
            { label: 'Write Service Review', to: '/customer/reviews', icon: Star },
          ].map((shortcut) => (
            <Link
              key={shortcut.to}
              to={shortcut.to}
              className="bg-white border border-slate-200/90 hover:border-[#2563EB]/40 rounded-2xl p-4 flex items-center gap-3 qf-card-hover"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                <shortcut.icon className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-[#0F172A]">{shortcut.label}</span>
            </Link>
          ))}
        </section>

        {/* Recommended Services */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-[#0F172A]">Recommended Services</h2>
              <p className="text-xs text-[#64748B]">Configure requirements and schedule a nearby specialist</p>
            </div>
            <Link to="/services" className="text-xs font-bold text-[#2563EB] hover:underline">
              Browse all →
            </Link>
          </div>

          {loadingServices ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <CardSkeleton count={4} />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {services.slice(0, 8).map((srv) => {
                const vis = getServiceVisual(srv.name, srv.categoryName);
                const Icon = vis.icon;
                const pricingMeta = getPricingModelMeta(srv.pricingModel);
                return (
                  <div
                    key={srv.uniqueId}
                    className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between gap-4 qf-card-hover"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${vis.iconBg}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${pricingMeta.badge}`}>
                          {pricingMeta.label}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-[#0F172A] line-clamp-1">{srv.name}</h3>
                        <p className="text-xs text-[#64748B] line-clamp-2 mt-1">
                          {srv.shortDescription || vis.guidance}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-[#64748B] uppercase block">From</span>
                        <span className="text-base font-extrabold text-[#14213D] tabular-nums">
                          {srv.pricingModel === 'QUOTATION' ? 'Quote' : `₹${srv.startingPrice || 249}`}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleBookService(srv)}
                        className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold transition"
                      >
                        Book
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
