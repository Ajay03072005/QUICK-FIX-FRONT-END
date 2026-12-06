import React, { useCallback, useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { PlayCircle, CheckCircle2, Phone, ArrowLeft, Navigation, MapPin } from 'lucide-react';
import ProviderPortalNav from '../../components/provider/ProviderPortalNav';
import Footer from '../../components/common/Footer';
import StatusBadge from '../../components/common/StatusBadge';
import StatusTimeline from '../../components/booking/StatusTimeline';
import LeafletMapComponent from '../../components/map/LeafletMapComponent';
import { bookingApi } from '../../api/bookingApi';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { useTrackingSocket } from '../../hooks/useTrackingSocket';

export default function ActiveServicePage() {
  const { uniqueId } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [trackingError, setTrackingError] = useState('');
  const watchIdRef = useRef(null);

  const { showToast } = useNotification();
  const { token, user } = useAuth();
  const onLocation = useCallback(() => {}, []);
  const { connectionState, sendLocation } = useTrackingSocket({
    bookingUniqueId: booking?.bookingUniqueId || uniqueId,
    token,
    onLocation,
    enabled: booking?.status === 'PROVIDER_EN_ROUTE',
  });

  useEffect(() => () => {
    if (watchIdRef.current != null) navigator.geolocation.clearWatch(watchIdRef.current);
  }, []);

  useEffect(() => {
    if (booking?.status !== 'PROVIDER_EN_ROUTE') return undefined;
    if (!navigator.geolocation) {
      setTrackingError('This browser does not support live GPS sharing.');
      return undefined;
    }
    setTrackingError('');
    watchIdRef.current = navigator.geolocation.watchPosition(
      ({ coords, timestamp }) => {
        const sent = sendLocation({
          latitude: coords.latitude,
          longitude: coords.longitude,
          heading: coords.heading,
          speed: coords.speed,
          recordedAt: new Date(timestamp).toISOString(),
        });
        if (!sent) setTrackingError('Connecting to live WebSocket before streaming coordinates...');
      },
      (error) =>
        setTrackingError(
          error.code === error.PERMISSION_DENIED
            ? 'Location permission is required while travelling to customer.'
            : 'Unable to read GPS location.'
        ),
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );
    return () => {
      if (watchIdRef.current != null) navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    };
  }, [booking?.status, sendLocation]);

  const fetchActiveBooking = useCallback(() => {
    if (uniqueId) {
      bookingApi
        .getBookingById(uniqueId)
        .then((data) => setBooking(data))
        .finally(() => setLoading(false));
    } else if (user?.providerUniqueId) {
      bookingApi
        .getProviderBookings(user.providerUniqueId)
        .then((list) => {
          const active = (list || []).find((b) =>
            ['PROVIDER_ACCEPTED', 'CONFIRMED', 'PROVIDER_EN_ROUTE', 'IN_PROGRESS'].includes(
              String(b.status || '').toUpperCase()
            )
          );
          setBooking(active || null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [uniqueId, user?.providerUniqueId]);

  useEffect(() => {
    fetchActiveBooking();
  }, [fetchActiveBooking]);

  const handleMarkEnRoute = async () => {
    try {
      const updated = await bookingApi.markEnRoute(booking.bookingUniqueId || uniqueId);
      setBooking({ ...updated });
      showToast('Status updated: En Route! GPS sharing enabled.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update status', 'error');
    }
  };

  const handleStartService = async () => {
    try {
      const updated = await bookingApi.startBooking(booking.bookingUniqueId || uniqueId);
      setBooking({ ...updated });
      showToast('Service Started! Status is now In Progress.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not start service', 'error');
    }
  };

  const handleCompleteService = async () => {
    try {
      const updated = await bookingApi.completeBooking(booking.bookingUniqueId || uniqueId);
      setBooking({ ...updated });
      showToast('Service Marked Completed!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not complete service', 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <ProviderPortalNav />
        <div className="container mx-auto px-4 py-24 text-center text-sm font-semibold text-[#64748B] flex-1">
          Loading active job telemetry...
        </div>
        <Footer />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <ProviderPortalNav />
        <main className="container mx-auto px-4 py-20 flex-1 text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-[#0F172A]">No Active Service Selected</h1>
          <p className="text-sm text-[#64748B]">
            Accept an incoming request or select a confirmed appointment from your dashboard.
          </p>
          <Link
            to="/provider/dashboard"
            className="inline-flex px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-sm transition"
          >
            Back to Provider Dashboard
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const isAccepted = booking.status === 'PROVIDER_ACCEPTED' || booking.status === 'CONFIRMED';
  const isEnRoute = booking.status === 'PROVIDER_EN_ROUTE';
  const isInProgress = booking.status === 'IN_PROGRESS';
  const isCompleted = booking.status === 'COMPLETED';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <ProviderPortalNav />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 space-y-6 max-w-5xl animate-fadeIn">
        <div className="flex items-center justify-between">
          <Link
            to="/provider/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#2563EB] transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <StatusBadge status={booking.status} />
        </div>

        {/* Hero Job Execution Card */}
        <div className="bg-[#14213D] text-white p-6 sm:p-8 rounded-2xl shadow-lg space-y-6 relative overflow-hidden">
          <div className="border-b border-white/10 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold text-[#F59E0B] uppercase tracking-wider">
                Job Execution Console
              </span>
              <h1 className="text-2xl font-extrabold text-white mt-0.5">
                {booking.serviceName || 'Home Service'}
              </h1>
              <p className="text-xs text-slate-400 font-mono">
                Ref: {booking.bookingUniqueId || uniqueId}
              </p>
            </div>

            <div className="text-left sm:text-right bg-white/10 px-4 py-3 rounded-xl border border-white/15">
              <span className="block text-[10px] font-bold text-slate-300 uppercase">Total Job Fare</span>
              <span className="text-2xl font-extrabold text-[#F59E0B] tabular-nums">
                ₹{(booking.totalAmount || booking.totalPrice || 0).toFixed(2)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-200">
            <div className="bg-white/10 p-4 rounded-xl border border-white/15 space-y-1">
              <span className="block font-bold text-slate-400 uppercase text-[10px]">Customer</span>
              <p className="font-bold text-white text-sm">
                {booking.recipientName || booking.customerName || 'Customer'}
              </p>
              {booking.recipientPhone || booking.customerPhone ? (
                <a
                  href={`tel:${booking.recipientPhone || booking.customerPhone}`}
                  className="text-[#60A5FA] font-bold hover:underline inline-flex items-center gap-1 mt-1"
                >
                  <Phone className="w-3.5 h-3.5" /> {booking.recipientPhone || booking.customerPhone}
                </a>
              ) : (
                <span className="text-slate-400 block">Phone available inside booking details</span>
              )}
            </div>

            <div className="bg-white/10 p-4 rounded-xl border border-white/15 space-y-1">
              <span className="block font-bold text-slate-400 uppercase text-[10px]">Destination</span>
              <p className="font-semibold text-white">
                {booking.addressLine1 || booking.customerAddress || 'Customer Address'}
              </p>
              {booking.distanceKm != null && (
                <span className="text-[11px] text-[#F59E0B] font-bold block">
                  {booking.distanceKm} km distance
                </span>
              )}
            </div>
          </div>

          {isEnRoute && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center justify-between ${
                connectionState === 'connected'
                  ? 'border-emerald-400/30 bg-[#16A34A]/20 text-emerald-200'
                  : 'border-amber-400/30 bg-amber-500/20 text-amber-200'
              }`}
            >
              <span>
                {trackingError ||
                  (connectionState === 'connected'
                    ? 'Live GPS coordinates streaming to customer tracker'
                    : 'Connecting live WebSocket tracking...')}
              </span>
            </div>
          )}

          {/* Action Workflow Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            {isAccepted && (
              <button
                type="button"
                onClick={handleMarkEnRoute}
                className="flex-1 py-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2"
              >
                <Navigation className="w-4 h-4" /> Mark En Route (Start Travel)
              </button>
            )}

            {(isAccepted || isEnRoute) && (
              <button
                type="button"
                onClick={handleStartService}
                className="flex-1 py-3.5 bg-[#F59E0B] hover:bg-amber-600 text-[#14213D] font-extrabold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2"
              >
                <PlayCircle className="w-4 h-4" /> Arrived & Start Service
              </button>
            )}

            {isInProgress && (
              <button
                type="button"
                onClick={handleCompleteService}
                className="flex-1 py-3.5 bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" /> Complete Service Job
              </button>
            )}

            {isCompleted && (
              <div className="w-full py-3.5 rounded-xl bg-[#16A34A]/20 border border-emerald-400/30 text-emerald-200 text-center text-xs font-bold">
                ✓ Service Completed & Logged
              </div>
            )}
          </div>
        </div>

        {/* Map + Status Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white p-4 rounded-2xl border border-slate-200/90 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#0F172A]">
              <MapPin className="w-4 h-4 text-[#2563EB]" /> Customer Site Location
            </div>
            <LeafletMapComponent
              customerLocation={{
                lat: Number(booking.latitude) || 11.0168,
                lng: Number(booking.longitude) || 76.9558,
                name: booking.customerAddress || 'Customer Location',
              }}
              providers={[]}
              height="380px"
            />
          </div>

          <div className="lg:col-span-6">
            <StatusTimeline currentStatus={booking.status} history={booking.statusHistory || []} />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
