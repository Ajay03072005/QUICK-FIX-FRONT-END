import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, MapPin, ChevronRight, CreditCard, FileText } from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import StatusBadge from '../../components/common/StatusBadge';
import PaymentStatusBadge from '../../components/payment/PaymentStatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/SkeletonLoader';
import { bookingApi } from '../../api/bookingApi';
import { useAuth } from '../../context/AuthContext';

export default function MyBookingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('ALL');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!user?.customerUniqueId) {
      setBookings([]);
      setLoading(false);
      return;
    }
    let mounted = true;
    setLoading(true);
    setLoadError(false);
    bookingApi
      .getCustomerBookings(user.customerUniqueId)
      .then((data) => {
        if (mounted) setBookings(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (mounted) setLoadError(true);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [user?.customerUniqueId]);

  const tabs = [
    { key: 'ALL', label: 'All Bookings' },
    { key: 'PENDING', label: 'Pending' },
    { key: 'ACTIVE', label: 'Active' },
    { key: 'COMPLETED', label: 'Completed' },
    { key: 'CANCELLED', label: 'Cancelled' },
  ];

  const validBookings = bookings.filter((b) => {
    const status = String(b.status || '').toUpperCase();
    if (status === 'DRAFT') return false;
    const hasProvider = Boolean(b.providerId || b.providerName || b.providerUniqueId);
    if (!hasProvider && status === 'PENDING') return false;
    return true;
  });

  const filteredBookings = validBookings.filter((b) => {
    const status = String(b.status || '').toUpperCase();
    const hasProvider = Boolean(b.providerId || b.providerName || b.providerUniqueId);
    if (activeTab === 'ALL') return true;
    if (activeTab === 'PENDING')
      return (
        ['WAITING_FOR_PROVIDER', 'WAITING_ACCEPTANCE', 'PROVIDER_SELECTED'].includes(status) ||
        (status === 'PENDING' && hasProvider)
      );
    if (activeTab === 'ACTIVE')
      return [
        'PROVIDER_ACCEPTED',
        'CONFIRMED',
        'ACCEPTED',
        'PROVIDER_EN_ROUTE',
        'IN_PROGRESS',
        'SERVICE_STARTED',
      ].includes(status);
    if (activeTab === 'CANCELLED')
      return [
        'CUSTOMER_CANCELLED',
        'PROVIDER_CANCELLED',
        'CANCELLED',
        'PROVIDER_REJECTED',
        'REJECTED',
      ].includes(status);
    return status === activeTab;
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 space-y-6 animate-fadeIn">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A]">My Bookings</h1>
            <p className="text-xs text-[#64748B]">Track live technicians, view receipts, and manage upcoming visits</p>
          </div>
          <Link
            to="/customer/find-service"
            className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-xs transition self-start sm:self-auto"
          >
            + Book New Service
          </Link>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200">
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                activeTab === tab.key
                  ? 'bg-[#14213D] text-white shadow-xs'
                  : 'bg-white text-[#64748B] hover:text-[#0F172A] border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <CardSkeleton count={4} />
          </div>
        ) : loadError ? (
          <EmptyState
            title="Could not load your bookings"
            description="Please check your connection and refresh the page."
            actionLabel="Reload Page"
            onAction={() => window.location.reload()}
          />
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            title="No bookings under this filter"
            description="You do not have any appointments matching this status yet."
            actionLabel="Explore Services"
            onAction={() => navigate('/customer/find-service')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredBookings.map((bkg) => (
              <div
                key={bkg.bookingUniqueId}
                className="bg-white p-6 rounded-2xl border border-slate-200/90 qf-card-hover flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold text-[#2563EB]">{bkg.bookingUniqueId}</span>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={bkg.status} />
                      {(bkg.status === 'COMPLETED' ||
                        ['PAID', 'SUCCESS', 'FAILED', 'REFUND_PENDING', 'REFUNDED'].includes(
                          bkg.paymentStatus
                        )) && <PaymentStatusBadge status={bkg.paymentStatus} />}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-extrabold text-[#0F172A] text-base sm:text-lg">{bkg.serviceName}</h2>
                    <p className="text-xs text-[#64748B] font-semibold mt-0.5">
                      Technician: <span className="text-[#0F172A]">{bkg.providerName || 'Assigned Pro'}</span>
                    </p>
                  </div>

                  <div className="p-3 bg-[#F8FAFC] rounded-xl border border-slate-200/60 space-y-1.5 text-xs text-[#64748B]">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>
                        {bkg.bookingDate} at {bkg.bookingTime}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                      <span className="truncate">{bkg.customerAddress}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <span className="block text-[10px] font-bold text-[#64748B] uppercase">Total Fare</span>
                    <span className="text-lg font-extrabold text-[#14213D] tabular-nums">₹{bkg.totalPrice}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {bkg.status === 'COMPLETED' &&
                    bkg.paymentStatus !== 'PAID' &&
                    bkg.paymentStatus !== 'SUCCESS' ? (
                      <Link
                        to={`/customer/payment/${bkg.bookingUniqueId}`}
                        className="px-3.5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs rounded-xl transition flex items-center gap-1"
                      >
                        <CreditCard className="w-3.5 h-3.5" /> Pay Now
                      </Link>
                    ) : bkg.paymentStatus === 'PAID' || bkg.paymentStatus === 'SUCCESS' ? (
                      <Link
                        to={`/customer/receipt/${bkg.bookingUniqueId}`}
                        className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-[#16A34A] border border-emerald-200 font-bold text-xs rounded-xl transition flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" /> Receipt
                      </Link>
                    ) : null}

                    <Link
                      to={`/customer/bookings/${bkg.bookingUniqueId}/track`}
                      className="px-3.5 py-2 bg-[#F8FAFC] hover:bg-slate-200 border border-slate-200 text-[#0F172A] font-bold text-xs rounded-xl transition flex items-center gap-1"
                    >
                      Track <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
