import React, { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Phone,
  MapPin,
  ArrowLeft,
  RefreshCw,
  CreditCard,
  FileText,
  CheckCircle2,
  Navigation,
  Clock,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import StatusTimeline from '../../components/booking/StatusTimeline';
import StatusBadge from '../../components/common/StatusBadge';
import PaymentStatusBadge from '../../components/payment/PaymentStatusBadge';
import ReceiptModal from '../../components/payment/ReceiptModal';
import LeafletMapComponent from '../../components/map/LeafletMapComponent';
import { Modal } from '../../components/ui/UiPrimitives';
import { bookingApi } from '../../api/bookingApi';
import { useNotification } from '../../context/NotificationContext';
import { trackingApi } from '../../api/trackingApi';
import { useTrackingSocket } from '../../hooks/useTrackingSocket';
import { useAuth } from '../../context/AuthContext';

export default function BookingTrackingPage() {
  const { uniqueId } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [changingProvider, setChangingProvider] = useState(false);
  const [providers, setProviders] = useState([]);
  const [updating, setUpdating] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [providerLocation, setProviderLocation] = useState(null);
  const [trackingError, setTrackingError] = useState('');
  const { token } = useAuth();
  const { showToast } = useNotification();

  const fetchBookingDetails = useCallback(() => {
    bookingApi
      .getBookingById(uniqueId)
      .then((data) => {
        setBooking(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [uniqueId]);

  useEffect(() => {
    fetchBookingDetails();
  }, [fetchBookingDetails]);

  const handleLocation = useCallback((location) => {
    setProviderLocation({
      ...location,
      lat: location.lat ?? location.latitude,
      lng: location.lng ?? location.longitude,
    });
    setTrackingError('');
  }, []);

  const { connectionState } = useTrackingSocket({
    bookingUniqueId: booking?.bookingUniqueId || uniqueId,
    token,
    onLocation: handleLocation,
    enabled: Boolean(booking?.providerUniqueId) && booking?.status === 'PROVIDER_EN_ROUTE',
  });

  useEffect(() => {
    if (!booking?.bookingUniqueId || !booking?.providerUniqueId) return;
    trackingApi
      .getLatest(booking.bookingUniqueId)
      .then(setProviderLocation)
      .catch(() => setTrackingError('Waiting for live technician GPS broadcast.'));
  }, [booking?.bookingUniqueId, booking?.providerUniqueId]);

  const canModifyProvider = ['PENDING', 'PROVIDER_SELECTED', 'WAITING_FOR_PROVIDER'].includes(
    booking?.status
  );

  const handleCancelBooking = async () => {
    setUpdating(true);
    try {
      const updated = await bookingApi.cancelBooking(booking.bookingUniqueId);
      setBooking(updated);
      setConfirmCancelOpen(false);
      showToast('Booking request cancelled.', 'success');
    } catch {
      showToast('This booking can no longer be cancelled.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleOpenProviderChange = async () => {
    setUpdating(true);
    try {
      setProviders(await bookingApi.findNearbyProvidersForBooking(booking.bookingUniqueId));
      setChangingProvider(true);
    } catch {
      showToast('Unable to load nearby providers.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleChangeProvider = async (providerUniqueId) => {
    setUpdating(true);
    try {
      const updated = await bookingApi.selectProviderForBooking(booking.bookingUniqueId, providerUniqueId);
      setBooking(updated);
      setChangingProvider(false);
      showToast('Provider updated. Your new provider will review the request.', 'success');
    } catch {
      showToast('Provider could not be changed after acceptance.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  if (loading || !booking) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Header />
        <div className="container mx-auto px-4 py-24 text-center flex-1 flex flex-col justify-center items-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#2563EB] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-[#64748B]">Loading live booking telemetry...</p>
        </div>
        <Footer />
      </div>
    );
  }

  const customerCoords = {
    lat: Number(booking.latitude) || 11.0125,
    lng: Number(booking.longitude) || 76.9515,
    name: booking.customerAddress || 'Service Location',
  };

  const hasLiveRoute =
    providerLocation?.lat != null &&
    providerLocation?.lng != null &&
    Number.isFinite(Number(providerLocation.lat)) &&
    Number.isFinite(Number(providerLocation.lng));

  const routeCoords = hasLiveRoute
    ? [
        [Number(providerLocation.lat), Number(providerLocation.lng)],
        [customerCoords.lat, customerCoords.lng],
      ]
    : null;

  const estDistance = Number(booking.distanceKm || 2.5);
  const estEtaMins =
    booking.status === 'PROVIDER_EN_ROUTE'
      ? Math.max(5, Math.round(estDistance * 3.5))
      : booking.status === 'IN_PROGRESS'
      ? 0
      : Math.max(12, Math.round(estDistance * 4));

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto px-4 lg:px-8 py-6 flex-1 space-y-6 animate-fadeIn">
        {/* Top Action Bar */}
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/customer/bookings"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#2563EB] transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to My Bookings
          </Link>

          <button
            type="button"
            onClick={fetchBookingDetails}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-2xs"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#2563EB]" /> Refresh Status
          </button>
        </div>

        {/* Hero Tracker Card */}
        <div className="bg-[#14213D] text-white p-6 sm:p-7 rounded-2xl shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute -right-16 -top-16 w-60 h-60 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none" />
          <div className="space-y-2 relative z-10">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-[#F59E0B] uppercase tracking-wider">
                <Navigation className="w-3 h-3" /> Live Tracking
              </span>
              <StatusBadge status={booking.status} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {booking.serviceName || 'Home Service'}
            </h1>
            <p className="text-xs text-slate-300 font-mono">
              Ref: {booking.bookingUniqueId || uniqueId} • {booking.bookingDate} at {booking.bookingTime}
            </p>
          </div>

          {/* Assigned Provider Floating Card */}
          <div className="bg-white/10 border border-white/15 rounded-2xl p-4 backdrop-blur-md flex items-center justify-between gap-4 relative z-10 min-w-[260px]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#2563EB] text-white flex items-center justify-center font-extrabold text-base shrink-0">
                {(booking.providerName || 'Q').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase text-slate-400">Assigned Technician</span>
                <h2 className="text-sm font-extrabold text-white truncate">
                  {booking.providerName || 'Quick-Fix Partner'}
                </h2>
                <span className="text-[11px] text-[#60A5FA] font-semibold">
                  {booking.status === 'IN_PROGRESS'
                    ? 'On-site working'
                    : booking.status === 'COMPLETED'
                    ? 'Job finished'
                    : `Est. ETA ~${estEtaMins} min`}
                </span>
              </div>
            </div>

            <a
              href={`tel:${booking.providerPhone || '+919876543210'}`}
              className="p-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white shadow-md transition shrink-0"
              title="Call Technician"
            >
              <Phone className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Payment Banner */}
        {booking.paymentStatus === 'PAID' || booking.paymentStatus === 'SUCCESS' ? (
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-white text-[#16A34A] border border-emerald-200 rounded-xl flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold text-[#0F172A]">Payment Verified</h2>
                  <PaymentStatusBadge status="PAID" />
                </div>
                <p className="text-xs text-[#16A34A] font-medium mt-0.5 tabular-nums">
                  Total Paid: ₹{(booking.totalPrice || booking.totalAmount || 0).toFixed(2)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowReceipt(true)}
              className="px-4 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold inline-flex items-center gap-2 shrink-0"
            >
              <FileText className="w-4 h-4" /> View Verified Receipt
            </button>
          </section>
        ) : booking.status === 'COMPLETED' ? (
          <section className="rounded-2xl border border-blue-200 bg-blue-50/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-white text-[#2563EB] border border-blue-200 rounded-xl flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold text-[#0F172A]">Service Completed — Settlement Ready</h2>
                  <PaymentStatusBadge status="PENDING" />
                </div>
                <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                  Total amount due: ₹{(booking.totalPrice || booking.totalAmount || 0).toFixed(2)}
                </p>
              </div>
            </div>
            <Link
              to={`/customer/payment/${booking.bookingUniqueId || uniqueId}`}
              className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-2 shrink-0"
            >
              <CreditCard className="w-4 h-4" /> Proceed to Payment
            </Link>
          </section>
        ) : null}

        {/* Pre-Acceptance Actions */}
        {canModifyProvider && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-extrabold text-[#0F172A]">Awaiting Technician Acceptance</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  You can switch to another nearby technician or cancel this request anytime before confirmation.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenProviderChange}
                disabled={updating}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#2563EB] hover:bg-blue-50 transition"
              >
                Switch Provider
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancelOpen(true)}
                disabled={updating}
                className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white text-xs font-bold transition"
              >
                Cancel Request
              </button>
            </div>
          </section>
        )}

        {changingProvider && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-extrabold text-[#0F172A] text-sm">Select Alternative Technician</h2>
                <p className="text-xs text-[#64748B]">Instant switch before acceptance</p>
              </div>
              <button
                type="button"
                onClick={() => setChangingProvider(false)}
                className="text-xs font-bold text-[#64748B] hover:text-[#0F172A]"
              >
                Close
              </button>
            </div>
            {providers.length === 0 ? (
              <p className="text-xs text-[#64748B]">No alternative providers available nearby right now.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {providers.map((provider) => (
                  <button
                    type="button"
                    key={provider.providerUniqueId}
                    disabled={updating}
                    onClick={() => handleChangeProvider(provider.providerUniqueId)}
                    className="rounded-xl border border-slate-200 p-4 text-left hover:border-[#2563EB] hover:bg-blue-50/40 transition flex items-center justify-between"
                  >
                    <div>
                      <span className="block font-extrabold text-sm text-[#0F172A]">
                        {provider.providerName || provider.name}
                      </span>
                      <span className="mt-1 block text-xs text-[#64748B]">
                        {provider.distance} km away
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-[#2563EB] tabular-nums">
                      ₹{provider.totalAmount}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Map-Focused Tracking Grid (Uber / Rapido Inspired) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Map Focus (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#2563EB]" />
                  <h3 className="font-extrabold text-[#0F172A] text-sm">Live Route & Arrival Map</h3>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  {booking.status === 'PROVIDER_EN_ROUTE' && (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        connectionState === 'connected' && !providerLocation?.stale
                          ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {connectionState === 'connected' && !providerLocation?.stale
                        ? '● Live GPS Stream'
                        : 'Connecting GPS...'}
                    </span>
                  )}
                  <span className="text-xs font-bold text-[#14213D] bg-[#F8FAFC] border border-slate-200 px-2.5 py-0.5 rounded-full tabular-nums">
                    {estDistance.toFixed(1)} km
                  </span>
                </div>
              </div>

              {trackingError && booking.status === 'PROVIDER_EN_ROUTE' && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  {trackingError}
                </p>
              )}

              <LeafletMapComponent
                customerLocation={customerCoords}
                providerLocation={providerLocation}
                route={routeCoords}
                providers={[]}
                height="460px"
              />

              {/* Bottom Telemetry Strip */}
              <div className="grid grid-cols-3 gap-3 bg-[#F8FAFC] p-3.5 rounded-xl border border-slate-200/70 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#64748B] block">Service Location</span>
                  <span className="font-bold text-[#0F172A] truncate block">{customerCoords.name}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#64748B] block">Estimated Arrival</span>
                  <span className="font-extrabold text-[#2563EB] tabular-nums">
                    {estEtaMins === 0 ? 'On-site' : `~${estEtaMins} mins`}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#64748B] block">Total Fare</span>
                  <span className="font-extrabold text-[#14213D] tabular-nums">
                    ₹{(booking.totalPrice || booking.totalAmount || 0).toFixed(0)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Timeline & Safety (5 Cols) */}
          <div className="lg:col-span-5 space-y-5">
            <StatusTimeline currentStatus={booking.status} history={booking.statusHistory || []} />

            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 space-y-3 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-[#0F172A]">
                <ShieldCheck className="w-4 h-4 text-[#16A34A]" /> Safety & Support Guarantee
              </div>
              <p className="text-[#64748B] leading-relaxed">
                Verify technician ID on arrival. Need urgent booking assistance? Contact Quick-Fix Help Desk from the footer or raise a ticket.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Cancel Confirmation Modal */}
      <Modal
        open={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        title="Cancel Booking Request?"
        subtitle="Confirm cancellation before the provider accepts"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
            <span>
              Cancelling will release booking <strong>#{booking.bookingUniqueId}</strong> immediately.
            </span>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmCancelOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#64748B]"
            >
              Keep Booking
            </button>
            <button
              type="button"
              onClick={handleCancelBooking}
              disabled={updating}
              className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
            >
              {updating ? 'Cancelling...' : 'Confirm Cancellation'}
            </button>
          </div>
        </div>
      </Modal>

      {showReceipt && (
        <ReceiptModal
          bookingUniqueId={booking.bookingUniqueId || uniqueId}
          onClose={() => setShowReceipt(false)}
        />
      )}

      <Footer />
    </div>
  );
}
