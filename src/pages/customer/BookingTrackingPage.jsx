import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Phone,
  MapPin,
  ArrowLeft,
  RefreshCw,
  CreditCard,
  FileText,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Crosshair,
  ChevronUp,
  ChevronDown,
  Wifi,
  WifiOff,
} from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import StatusTimeline from '../../components/booking/StatusTimeline';
import StatusBadge from '../../components/common/StatusBadge';
import StarRating from '../../components/common/StarRating';
import PaymentStatusBadge from '../../components/payment/PaymentStatusBadge';
import ReceiptModal from '../../components/payment/ReceiptModal';
import LeafletMapComponent from '../../components/map/LeafletMapComponent';
import { Modal } from '../../components/ui/UiPrimitives';
import { bookingApi } from '../../api/bookingApi';
import { useNotification } from '../../context/NotificationContext';
import { trackingApi } from '../../api/trackingApi';
import { useTrackingSocket } from '../../hooks/useTrackingSocket';
import { useAuth } from '../../context/AuthContext';
import { fetchRoadRoute, formatEtaText, haversineMeters } from '../../utils/routingService';

const STALE_THRESHOLD_MS = 45000;
const TERMINAL_STATUSES = [
  'COMPLETED',
  'CUSTOMER_CANCELLED',
  'PROVIDER_CANCELLED',
  'CANCELLED',
  'PROVIDER_REJECTED',
  'REJECTED',
];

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
  const [breadcrumb, setBreadcrumb] = useState([]);
  const [roadRoute, setRoadRoute] = useState(null);
  const [trackingError, setTrackingError] = useState('');
  const [recenterKey, setRecenterKey] = useState(0);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [nowTickMs, setNowTickMs] = useState(() => Date.now());

  const lastRouteOriginRef = useRef({ lat: null, lng: null, timeMs: 0 });
  const { token } = useAuth();
  const { showToast } = useNotification();

  const resolvedBookingId = booking?.bookingUniqueId || uniqueId;

  const fetchLatestTrackingState = useCallback(async () => {
    if (!resolvedBookingId) return;
    try {
      const [latest, hist] = await Promise.all([
        trackingApi.getLatest(resolvedBookingId).catch(() => null),
        trackingApi.getHistory(resolvedBookingId).catch(() => []),
      ]);
      if (latest) {
        setProviderLocation(latest);
        if (latest.bookingStatus) {
          setBooking((prev) => (prev ? { ...prev, status: latest.bookingStatus } : prev));
        }
        setTrackingError('');
      }
      if (Array.isArray(hist) && hist.length >= 2) {
        const ordered = [...hist]
          .reverse()
          .filter((p) => Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng)))
          .map((p) => [Number(p.lat), Number(p.lng)]);
        setBreadcrumb(ordered);
      }
    } catch {
      setTrackingError('Unable to fetch latest location.');
    }
  }, [resolvedBookingId]);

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

  useEffect(() => {
    if (!booking?.bookingUniqueId || !booking?.providerUniqueId) return;
    fetchLatestTrackingState();
  }, [booking?.bookingUniqueId, booking?.providerUniqueId, fetchLatestTrackingState]);

  const handleTrackingEvent = useCallback((event) => {
    if (!event) return;
    if (event.bookingStatus) {
      setBooking((prev) => (prev ? { ...prev, status: event.bookingStatus } : prev));
    }
    if (Number.isFinite(Number(event.latitude)) && Number.isFinite(Number(event.longitude))) {
      const normalized = {
        ...event,
        lat: Number(event.latitude),
        lng: Number(event.longitude),
      };
      setProviderLocation(normalized);
      setTrackingError('');
      setBreadcrumb((prev) => {
        const last = prev[prev.length - 1];
        if (last && last[0] === normalized.lat && last[1] === normalized.lng) return prev;
        return [...prev.slice(-99), [normalized.lat, normalized.lng]];
      });
    }
  }, []);

  const handleReconnect = useCallback(() => {
    fetchBookingDetails();
    fetchLatestTrackingState();
  }, [fetchBookingDetails, fetchLatestTrackingState]);

  const isBookingTerminal = TERMINAL_STATUSES.includes(String(booking?.status || '').toUpperCase());

  const { connectionState, reconnect } = useTrackingSocket({
    bookingUniqueId: resolvedBookingId,
    token,
    onLocation: handleTrackingEvent,
    onReconnect: handleReconnect,
    enabled: Boolean(resolvedBookingId) && Boolean(booking?.providerUniqueId) && !isBookingTerminal,
  });

  // Periodic 1s clock tick to compute live "Xs ago" and stale state accurately
  useEffect(() => {
    const timer = window.setInterval(() => setNowTickMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Recalculate street road route & ETA cleanly without hammering routing API
  useEffect(() => {
    const pLat = providerLocation?.lat ?? booking?.providerLatitude;
    const pLng = providerLocation?.lng ?? booking?.providerLongitude;
    const cLat = booking?.latitude;
    const cLng = booking?.longitude;
    if (!Number.isFinite(Number(pLat)) || !Number.isFinite(Number(pLng))) return;
    if (!Number.isFinite(Number(cLat)) || !Number.isFinite(Number(cLng))) return;

    const now = Date.now();
    const prevOrigin = lastRouteOriginRef.current;
    const moved =
      prevOrigin.lat != null && prevOrigin.lng != null
        ? haversineMeters(prevOrigin.lat, prevOrigin.lng, Number(pLat), Number(pLng))
        : Infinity;

    if (prevOrigin.lat != null && moved < 80 && now - prevOrigin.timeMs < 25000) {
      return;
    }

    lastRouteOriginRef.current = { lat: Number(pLat), lng: Number(pLng), timeMs: now };
    fetchRoadRoute(
      { lat: Number(pLat), lng: Number(pLng) },
      { lat: Number(cLat), lng: Number(cLng) }
    ).then((routeInfo) => {
      if (routeInfo) setRoadRoute(routeInfo);
    });
  }, [providerLocation?.lat, providerLocation?.lng, booking?.providerLatitude, booking?.providerLongitude, booking?.latitude, booking?.longitude]);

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
      showToast('Provider changed cleanly.', 'success');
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
          <p className="text-sm font-semibold text-[#64748B]">Loading live Rapido-style tracking...</p>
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

  const isTravelActive =
    booking.status === 'PROVIDER_EN_ROUTE' || booking.status === 'PROVIDER_NEARBY';

  const lastReceivedEpoch = providerLocation?.receivedAtEpochMs
    ? Number(providerLocation.receivedAtEpochMs)
    : providerLocation?.receivedAt
    ? new Date(providerLocation.receivedAt).getTime()
    : null;

  const secondsSinceUpdate =
    lastReceivedEpoch != null ? Math.max(0, Math.round((nowTickMs - lastReceivedEpoch) / 1000)) : null;

  const isStaleSignal =
    Boolean(providerLocation?.stale) ||
    (isTravelActive && lastReceivedEpoch != null && nowTickMs - lastReceivedEpoch > STALE_THRESHOLD_MS);

  const liveDistanceKm =
    roadRoute?.distanceKm ??
    providerLocation?.distanceRemainingKm ??
    (booking.distanceKm != null ? Number(booking.distanceKm) : null);

  const liveEtaSeconds =
    booking.status === 'PROVIDER_ARRIVED' || booking.status === 'IN_PROGRESS' || booking.status === 'COMPLETED'
      ? 0
      : roadRoute?.durationSeconds ?? providerLocation?.etaSeconds ?? null;

  const markerLocation =
    providerLocation?.lat != null && providerLocation?.lng != null
      ? providerLocation
      : booking.providerLatitude != null && booking.providerLongitude != null
      ? { lat: Number(booking.providerLatitude), lng: Number(booking.providerLongitude) }
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      {/* RAPIDO-STYLE MAP-FIRST WORKSPACE */}
      <main className="flex-1 container mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 max-w-7xl animate-fadeIn">
        {/* Top Breadcrumb + Connection Status */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/customer/bookings"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#2563EB] transition"
          >
            <ArrowLeft className="w-4 h-4" /> My Bookings
          </Link>

          <div className="flex items-center gap-2">
            {!isBookingTerminal && (
              <button
                type="button"
                onClick={reconnect}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                  connectionState === 'connected' && !isStaleSignal
                    ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                    : connectionState === 'reconnecting'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-slate-100 text-[#64748B] border-slate-200'
                }`}
              >
                {connectionState === 'connected' ? (
                  <Wifi className="w-3 h-3" />
                ) : (
                  <WifiOff className="w-3 h-3" />
                )}
                <span>
                  {connectionState === 'connected' && !isStaleSignal
                    ? 'Live Connected'
                    : connectionState === 'reconnecting'
                    ? 'Reconnecting...'
                    : isStaleSignal
                    ? 'Waiting for GPS'
                    : 'Connected'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReconnect}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-[#0F172A] rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#2563EB]" /> Sync
            </button>
          </div>
        </div>

        {/* Main Split / Mobile Stack */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Primary Full-Focus Map Canvas (7 cols desktop / Top Full-Screen Mobile) */}
          <div className="lg:col-span-7 relative">
            {/* Top Floating Telemetry HUD over Map */}
            <div className="mb-3 bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <StatusBadge status={booking.status} />
                {isTravelActive && (
                  <span className="text-xs font-bold text-[#14213D] tabular-nums">
                    {liveDistanceKm != null ? `${Number(liveDistanceKm).toFixed(1)} km away` : 'Calculating distance...'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 text-xs">
                {isTravelActive && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-50 text-[#2563EB] font-extrabold tabular-nums">
                    <Clock className="w-3.5 h-3.5" /> ETA: {formatEtaText(liveEtaSeconds)}
                  </span>
                )}

                {secondsSinceUpdate != null && isTravelActive && (
                  <span
                    className={`text-[11px] font-semibold tabular-nums ${
                      isStaleSignal ? 'text-[#F59E0B]' : 'text-[#64748B]'
                    }`}
                  >
                    {isStaleSignal ? `Signal paused (${secondsSinceUpdate}s ago)` : `Updated ${secondsSinceUpdate}s ago`}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setRecenterKey((k) => k + 1)}
                  className="p-1.5 rounded-xl bg-[#F8FAFC] hover:bg-slate-200 border border-slate-200 text-[#14213D]"
                  title="Recenter Map"
                >
                  <Crosshair className="w-4 h-4 text-[#2563EB]" />
                </button>
              </div>
            </div>

            {isTravelActive && (trackingError || isStaleSignal) && (
              <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" />
                <span>
                  {trackingError ||
                    'Technician GPS signal is temporarily stale (phone may be in background or low reception). Showing last verified position.'}
                </span>
              </div>
            )}

            <LeafletMapComponent
              customerLocation={customerCoords}
              providerLocation={markerLocation}
              route={roadRoute?.coordinates || null}
              breadcrumb={breadcrumb}
              recenterKey={recenterKey}
              height="520px"
            />

            {roadRoute && (
              <div className="mt-2 flex items-center justify-between px-2 text-[11px] text-[#64748B]">
                <span>
                  Route source:{' '}
                  <strong className="text-[#0F172A]">
                    {roadRoute.source === 'osrm'
                      ? 'OpenStreetMap Driving Route'
                      : roadRoute.source === 'mapbox'
                      ? 'Mapbox Directions'
                      : 'Estimated Proximity Path'}
                  </strong>
                </span>
                <span className="tabular-nums">
                  {roadRoute.distanceKm} km • {formatEtaText(roadRoute.durationSeconds)}
                </span>
              </div>
            )}
          </div>

          {/* Rapido-Style Expandable Provider Bottom Sheet / Desktop Dock (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* Bottom Sheet Card */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-lg overflow-hidden">
              {/* Mobile drag handle header */}
              <button
                type="button"
                onClick={() => setSheetExpanded((v) => !v)}
                className="w-full pt-2.5 pb-1 flex flex-col items-center lg:hidden"
                aria-label="Toggle tracking details"
              >
                <span className="w-10 h-1 rounded-full bg-slate-300 mb-1" />
              </button>

              {/* Sheet Core Summary */}
              <div className="p-5 sm:p-6 bg-[#14213D] text-white space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#F59E0B]">
                      {booking.serviceName || 'Home Service'}
                    </span>
                    <h1 className="text-lg sm:text-xl font-extrabold mt-0.5">
                      {booking.status === 'PROVIDER_ARRIVED'
                        ? 'Technician has arrived at your doorstep'
                        : booking.status === 'PROVIDER_NEARBY'
                        ? 'Technician is just around the corner'
                        : booking.status === 'PROVIDER_EN_ROUTE'
                        ? `Arriving in ${formatEtaText(liveEtaSeconds)}`
                        : booking.status === 'IN_PROGRESS'
                        ? 'Service work in progress'
                        : booking.status === 'COMPLETED'
                        ? 'Service completed'
                        : 'Booking confirmed & preparing'}
                    </h1>
                    <p className="text-[11px] text-slate-300 font-mono mt-0.5">
                      Booking #{resolvedBookingId} • {booking.bookingDate} at {booking.bookingTime}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSheetExpanded((v) => !v)}
                    className="lg:hidden p-2 rounded-xl bg-white/10 text-white shrink-0"
                  >
                    {sheetExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                  </button>
                </div>

                {/* Provider Card Row */}
                <div className="bg-white/10 border border-white/15 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-[#2563EB] text-white flex items-center justify-center text-lg font-extrabold shrink-0">
                      {(booking.providerName || 'Q').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-sm font-extrabold text-white truncate">
                          {booking.providerName || 'Quick-Fix Specialist'}
                        </h2>
                        <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                      </div>
                      <div className="mt-0.5">
                        <StarRating rating={booking.providerRating || 4.8} />
                      </div>
                      {liveDistanceKm != null && (
                        <p className="text-[11px] text-[#F59E0B] font-bold mt-0.5 tabular-nums">
                          {Number(liveDistanceKm).toFixed(1)} km away •{' '}
                          {isTravelActive ? formatEtaText(liveEtaSeconds) : booking.status}
                        </p>
                      )}
                    </div>
                  </div>

                  <a
                    href={`tel:${booking.providerPhone || '+919876543210'}`}
                    className="p-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white shadow-md transition shrink-0"
                    title="Call Provider"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Payment Banner Inside Sheet */}
              <div className="p-5 sm:p-6 space-y-5">
                {booking.paymentStatus === 'PAID' || booking.paymentStatus === 'SUCCESS' ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />
                      <div>
                        <PaymentStatusBadge status="PAID" />
                        <p className="text-xs font-bold text-[#0F172A] mt-1 tabular-nums">
                          ₹{(booking.totalPrice || booking.totalAmount || 0).toFixed(2)} paid
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowReceipt(true)}
                      className="px-3.5 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" /> Receipt
                    </button>
                  </div>
                ) : booking.status === 'COMPLETED' ? (
                  <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-extrabold text-[#0F172A] block">
                        Payment Due: ₹{(booking.totalPrice || booking.totalAmount || 0).toFixed(2)}
                      </span>
                      <span className="text-[11px] text-[#64748B]">Pay online or directly to provider</span>
                    </div>
                    <Link
                      to={`/customer/payment/${resolvedBookingId}`}
                      className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                    >
                      <CreditCard className="w-3.5 h-3.5" /> Pay Now
                    </Link>
                  </div>
                ) : null}

                {canModifyProvider && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-3">
                    <p className="text-xs font-semibold text-amber-900">
                      Waiting for provider confirmation. You can switch provider or cancel anytime before acceptance.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleOpenProviderChange}
                        disabled={updating}
                        className="flex-1 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#2563EB]"
                      >
                        Switch Provider
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCancelOpen(true)}
                        disabled={updating}
                        className="flex-1 py-2 rounded-xl bg-[#DC2626] text-white text-xs font-bold"
                      >
                        Cancel Booking
                      </button>
                    </div>
                  </div>
                )}

                {changingProvider && (
                  <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-extrabold text-[#0F172A]">Choose Alternative Provider</span>
                      <button
                        type="button"
                        onClick={() => setChangingProvider(false)}
                        className="font-bold text-[#64748B]"
                      >
                        Close
                      </button>
                    </div>
                    {providers.map((p) => (
                      <button
                        type="button"
                        key={p.providerUniqueId}
                        disabled={updating}
                        onClick={() => handleChangeProvider(p.providerUniqueId)}
                        className="w-full rounded-xl bg-white border border-slate-200 p-3 text-left flex justify-between text-xs hover:border-[#2563EB]"
                      >
                        <span className="font-bold text-[#0F172A]">{p.providerName || p.name}</span>
                        <span className="font-bold text-[#2563EB] tabular-nums">
                          {p.distance} km • ₹{p.totalAmount}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Address & Expandable Timeline */}
                <div className={`${sheetExpanded ? 'block' : 'hidden lg:block'} space-y-4`}>
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/70 flex items-start gap-2.5 text-xs">
                    <MapPin className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-[#0F172A] block">Service Address</span>
                      <span className="text-[#64748B]">{customerCoords.name}</span>
                    </div>
                  </div>

                  <StatusTimeline currentStatus={booking.status} history={booking.statusHistory || []} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Cancel Modal */}
      <Modal
        open={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        title="Cancel Booking Request?"
      >
        <div className="space-y-4 text-xs">
          <p className="text-[#64748B]">
            Are you sure you want to cancel booking <strong>#{resolvedBookingId}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmCancelOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-[#64748B]"
            >
              Keep Booking
            </button>
            <button
              type="button"
              onClick={handleCancelBooking}
              disabled={updating}
              className="px-4 py-2 rounded-xl bg-[#DC2626] text-white font-bold"
            >
              {updating ? 'Cancelling...' : 'Confirm Cancel'}
            </button>
          </div>
        </div>
      </Modal>

      {showReceipt && (
        <ReceiptModal bookingUniqueId={resolvedBookingId} onClose={() => setShowReceipt(false)} />
      )}

      <Footer />
    </div>
  );
}
