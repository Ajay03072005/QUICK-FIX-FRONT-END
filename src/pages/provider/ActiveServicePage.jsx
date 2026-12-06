import React, { useCallback, useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  PlayCircle,
  CheckCircle2,
  Phone,
  ArrowLeft,
  Navigation,
  MapPin,
  Wifi,
  WifiOff,
  LocateFixed,
  Flag,
  Crosshair,
} from 'lucide-react';
import ProviderPortalNav from '../../components/provider/ProviderPortalNav';
import Footer from '../../components/common/Footer';
import StatusBadge from '../../components/common/StatusBadge';
import StatusTimeline from '../../components/booking/StatusTimeline';
import LeafletMapComponent from '../../components/map/LeafletMapComponent';
import { bookingApi } from '../../api/bookingApi';
import { trackingApi } from '../../api/trackingApi';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { useTrackingSocket } from '../../hooks/useTrackingSocket';
import { fetchRoadRoute, formatEtaText, haversineMeters } from '../../utils/routingService';

const MIN_SEND_INTERVAL_MS = 3500;
const HEARTBEAT_RESEND_MS = 10000;
const MIN_MOVEMENT_METERS = 8;

export default function ActiveServicePage() {
  const { uniqueId } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [trackingError, setTrackingError] = useState('');
  const [gpsTelemetry, setGpsTelemetry] = useState(null);
  const [transportMode, setTransportMode] = useState('idle'); // 'ws' | 'http' | 'idle'
  const [lastSentAtMs, setLastSentAtMs] = useState(null);
  const [roadRoute, setRoadRoute] = useState(null);
  const [recenterKey, setRecenterKey] = useState(0);

  const watchIdRef = useRef(null);
  const lastDispatchedRef = useRef({ timeMs: 0, lat: null, lng: null, recordedAtIso: '' });
  const latestCoordsRef = useRef(null);
  const lastRouteOriginRef = useRef({ lat: null, lng: null, timeMs: 0 });
  const isSendingHttpRef = useRef(false);

  const { showToast } = useNotification();
  const { token, user } = useAuth();

  const resolvedBookingId = booking?.bookingUniqueId || uniqueId;
  const isTravelActive =
    booking?.status === 'PROVIDER_EN_ROUTE' || booking?.status === 'PROVIDER_NEARBY';

  const onSocketEvent = useCallback((event) => {
    if (event?.bookingStatus) {
      setBooking((prev) => (prev ? { ...prev, status: event.bookingStatus } : prev));
    }
  }, []);

  const { connectionState, sendLocation, startSession, stopSession } = useTrackingSocket({
    bookingUniqueId: resolvedBookingId,
    token,
    onLocation: onSocketEvent,
    enabled: Boolean(resolvedBookingId) && isTravelActive,
  });

  const dispatchGpsUpdate = useCallback(
    async (coords, timestamp, forceSend = false) => {
      if (!resolvedBookingId || !coords) return;

      const lat = Number(coords.latitude);
      const lng = Number(coords.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const nowMs = Date.now();
      const prev = lastDispatchedRef.current;
      const elapsedMs = nowMs - prev.timeMs;

      if (!forceSend && elapsedMs < MIN_SEND_INTERVAL_MS) {
        return;
      }

      const movedMeters =
        prev.lat != null && prev.lng != null ? haversineMeters(prev.lat, prev.lng, lat, lng) : Infinity;

      // Filter noisy coarse cell/IP GPS jumps if we already sent a sharp fix recently
      const acc = Number.isFinite(coords.accuracy) ? Number(coords.accuracy) : null;
      if (!forceSend && acc != null) {
        if (acc > 250 && prev.accuracy != null && prev.accuracy <= 85 && elapsedMs < 25000) {
          return;
        }
        if (acc > 100 && movedMeters > 500 && elapsedMs < 6000) {
          return;
        }
      }

      if (!forceSend && movedMeters < MIN_MOVEMENT_METERS && elapsedMs < HEARTBEAT_RESEND_MS) {
        return;
      }

      const safeTimestampMs = Number.isFinite(timestamp) && timestamp <= nowMs ? timestamp : nowMs;
      let recordedAtIso = new Date(safeTimestampMs).toISOString();
      if (recordedAtIso === prev.recordedAtIso) {
        recordedAtIso = new Date(nowMs).toISOString();
      }

      const payload = {
        latitude: lat,
        longitude: lng,
        accuracy: Number.isFinite(coords.accuracy) ? Number(coords.accuracy) : null,
        heading: Number.isFinite(coords.heading) && coords.heading >= 0 ? Number(coords.heading) : null,
        speed: Number.isFinite(coords.speed) && coords.speed >= 0 ? Number(coords.speed) : null,
        recordedAt: recordedAtIso,
      };

      setGpsTelemetry({
        lat,
        lng,
        accuracy: payload.accuracy,
        heading: payload.heading,
        speed: payload.speed,
      });

      const sentOverWs = sendLocation(payload);
      if (sentOverWs) {
        lastDispatchedRef.current = { timeMs: nowMs, lat, lng, accuracy: acc, recordedAtIso };
        setTransportMode('ws');
        setLastSentAtMs(nowMs);
        setTrackingError('');
        return;
      }

      // Automatic HTTP REST fallback whenever WebSocket is unavailable
      if (isSendingHttpRef.current) return;
      isSendingHttpRef.current = true;
      try {
        await trackingApi.sendLocation(resolvedBookingId, payload);
        lastDispatchedRef.current = { timeMs: nowMs, lat, lng, accuracy: acc, recordedAtIso };
        setTransportMode('http');
        setLastSentAtMs(nowMs);
        setTrackingError('');
      } catch (err) {
        setTransportMode('idle');
        setTrackingError(err?.userMessage || 'Unable to sync GPS update. Retrying automatically...');
      } finally {
        isSendingHttpRef.current = false;
      }
    },
    [resolvedBookingId, sendLocation]
  );

  // Clean GPS watcher lifecycle bound strictly to active travel statuses
  useEffect(() => {
    if (!isTravelActive || !resolvedBookingId) {
      if (watchIdRef.current != null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setTransportMode('idle');
      return undefined;
    }

    if (!navigator.geolocation) {
      setTrackingError('This browser does not support Geolocation GPS.');
      return undefined;
    }

    setTrackingError('');

    // Trigger immediate fresh high-accuracy reading + continuous uncached watch
    navigator.geolocation.getCurrentPosition(
      ({ coords, timestamp }) => {
        latestCoordsRef.current = { coords, timestamp };
        dispatchGpsUpdate(coords, timestamp, true);
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
    );

    watchIdRef.current = navigator.geolocation.watchPosition(
      ({ coords, timestamp }) => {
        latestCoordsRef.current = { coords, timestamp };
        dispatchGpsUpdate(coords, timestamp, false);
      },
      (error) => {
        setTrackingError(
          error.code === error.PERMISSION_DENIED
            ? 'Location permission denied. Enable browser location permissions to stream live arrival.'
            : 'Searching for stable GPS signal...'
        );
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
    );

    // Periodic 4.5s keepalive heartbeat when stationary or moving smoothly
    const intervalId = window.setInterval(() => {
      if (latestCoordsRef.current) {
        const elapsed = Date.now() - lastDispatchedRef.current.timeMs;
        if (elapsed >= 4500) {
          dispatchGpsUpdate(latestCoordsRef.current.coords, Date.now(), false);
        }
      }
    }, 4500);

    return () => {
      window.clearInterval(intervalId);
      if (watchIdRef.current != null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [isTravelActive, resolvedBookingId, dispatchGpsUpdate]);

  // Road routing preview for provider while travelling
  useEffect(() => {
    if (!gpsTelemetry || !booking?.latitude || !booking?.longitude) return;
    const now = Date.now();
    const prevOrigin = lastRouteOriginRef.current;
    const moved =
      prevOrigin.lat != null && prevOrigin.lng != null
        ? haversineMeters(prevOrigin.lat, prevOrigin.lng, gpsTelemetry.lat, gpsTelemetry.lng)
        : Infinity;

    if (prevOrigin.lat != null && moved < 80 && now - prevOrigin.timeMs < 25000) {
      return;
    }

    lastRouteOriginRef.current = { lat: gpsTelemetry.lat, lng: gpsTelemetry.lng, timeMs: now };
    fetchRoadRoute(
      { lat: gpsTelemetry.lat, lng: gpsTelemetry.lng },
      { lat: booking.latitude, lng: booking.longitude }
    ).then((routeInfo) => {
      if (routeInfo) setRoadRoute(routeInfo);
    });
  }, [gpsTelemetry, booking?.latitude, booking?.longitude]);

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
            [
              'CONFIRMED',
              'PROVIDER_ACCEPTED',
              'PROVIDER_EN_ROUTE',
              'PROVIDER_NEARBY',
              'PROVIDER_ARRIVED',
              'IN_PROGRESS',
            ].includes(String(b.status || '').toUpperCase())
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

  const handleTransition = async (actionFn, toastMsg, extraHook) => {
    if (!resolvedBookingId) return;
    setUpdatingStatus(true);
    try {
      const updated = await actionFn(resolvedBookingId);
      setBooking(updated);
      extraHook?.();
      showToast(toastMsg, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update service status', 'error');
    } finally {
      setUpdatingStatus(false);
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
            Accept an incoming request or open a confirmed appointment from your dashboard.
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

  const st = String(booking.status || '').toUpperCase();
  const isConfirmed = st === 'PROVIDER_ACCEPTED' || st === 'CONFIRMED';
  const isEnRoute = st === 'PROVIDER_EN_ROUTE';
  const isNearby = st === 'PROVIDER_NEARBY';
  const isArrived = st === 'PROVIDER_ARRIVED';
  const isInProgress = st === 'IN_PROGRESS';
  const isCompleted = st === 'COMPLETED';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <ProviderPortalNav />

      <main className="container mx-auto px-4 lg:px-8 py-6 flex-1 space-y-6 max-w-6xl animate-fadeIn">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/provider/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#2563EB] transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>

          <div className="flex items-center gap-2">
            {isTravelActive && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                  connectionState === 'connected'
                    ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                    : transportMode === 'http'
                    ? 'bg-blue-50 text-[#2563EB] border-blue-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {connectionState === 'connected' ? (
                  <>
                    <Wifi className="w-3 h-3" /> Live WebSocket GPS
                  </>
                ) : transportMode === 'http' ? (
                  <>
                    <LocateFixed className="w-3 h-3" /> HTTPS GPS Sync
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3" /> Reconnecting GPS...
                  </>
                )}
              </span>
            )}
            <StatusBadge status={booking.status} />
          </div>
        </div>

        {/* Hero Job Control Panel */}
        <div className="bg-[#14213D] text-white p-6 sm:p-7 rounded-2xl shadow-lg space-y-5 relative overflow-hidden">
          <div className="border-b border-white/10 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold text-[#F59E0B] uppercase tracking-wider">
                Live Dispatch & Navigation
              </span>
              <h1 className="text-2xl font-extrabold text-white mt-0.5">
                {booking.serviceName || 'Home Service'}
              </h1>
              <p className="text-xs text-slate-400 font-mono">
                Ref: {resolvedBookingId} • {booking.bookingDate} at {booking.bookingTime}
              </p>
            </div>

            <div className="bg-white/10 px-4 py-3 rounded-xl border border-white/15 text-left sm:text-right">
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
                <span className="text-slate-400 block">Contact visible on dispatch</span>
              )}
            </div>

            <div className="bg-white/10 p-4 rounded-xl border border-white/15 space-y-1">
              <span className="block font-bold text-slate-400 uppercase text-[10px]">
                Customer Destination
              </span>
              <p className="font-semibold text-white">
                {booking.addressLine1 || booking.customerAddress || 'Customer Address'}
              </p>
              <span className="text-[11px] text-[#F59E0B] font-bold block tabular-nums">
                {roadRoute
                  ? `${roadRoute.distanceKm} km road • ${formatEtaText(roadRoute.durationSeconds)} ETA`
                  : booking.distanceKm != null
                  ? `${booking.distanceKm} km away`
                  : 'Destination coordinates ready'}
              </span>
            </div>
          </div>

          {/* Live GPS Diagnostics Banner */}
          {isTravelActive && (
            <div className="rounded-xl border border-white/15 bg-white/8 p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                <span>
                  {trackingError ||
                    (gpsTelemetry
                      ? `Streaming GPS (${gpsTelemetry.lat.toFixed(5)}, ${gpsTelemetry.lng.toFixed(5)})`
                      : 'Requesting device GPS fix...')}
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-300 tabular-nums">
                {gpsTelemetry?.accuracy != null && (
                  <span>Accuracy ±{Math.round(gpsTelemetry.accuracy)}m</span>
                )}
                {lastSentAtMs && (
                  <span>Last synced: {new Date(lastSentAtMs).toLocaleTimeString()}</span>
                )}
              </div>
            </div>
          )}

          {/* Action Workflow Buttons */}
          <div className="flex flex-wrap gap-3 pt-1">
            {isConfirmed && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() =>
                  handleTransition(
                    bookingApi.markEnRoute,
                    'En route! Sharing your live GPS location with customer.',
                    () => startSession()
                  )
                }
                className="flex-1 min-w-[200px] py-3.5 px-5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2"
              >
                <Navigation className="w-4 h-4" /> Start Travel (Share Live GPS)
              </button>
            )}

            {isEnRoute && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() =>
                  handleTransition(bookingApi.markNearby, 'Customer alerted that you are nearby!')
                }
                className="py-3.5 px-5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-bold text-xs sm:text-sm rounded-xl transition flex items-center justify-center gap-2"
              >
                <MapPin className="w-4 h-4" /> Mark Nearby
              </button>
            )}

            {(isEnRoute || isNearby) && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() =>
                  handleTransition(
                    bookingApi.markArrived,
                    'Marked arrived! Live travel tracking stopped.',
                    () => stopSession('PROVIDER_ARRIVED')
                  )
                }
                className="flex-1 min-w-[180px] py-3.5 px-5 bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2"
              >
                <Flag className="w-4 h-4" /> I Have Arrived
              </button>
            )}

            {(isConfirmed || isEnRoute || isNearby || isArrived) && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() =>
                  handleTransition(bookingApi.startBooking, 'Service started!', () =>
                    stopSession('SERVICE_STARTED')
                  )
                }
                className="flex-1 min-w-[180px] py-3.5 px-5 bg-[#F59E0B] hover:bg-amber-600 disabled:opacity-60 text-[#14213D] font-extrabold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2"
              >
                <PlayCircle className="w-4 h-4" /> Start Service Work
              </button>
            )}

            {isInProgress && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() =>
                  handleTransition(bookingApi.completeBooking, 'Job marked completed!')
                }
                className="flex-1 py-3.5 px-5 bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white font-extrabold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" /> Complete Service Job
              </button>
            )}

            {isCompleted && (
              <div className="w-full py-3.5 rounded-xl bg-[#16A34A]/20 border border-emerald-400/30 text-emerald-200 text-center text-xs font-bold">
                ✓ Service Completed & Session Closed
              </div>
            )}
          </div>
        </div>

        {/* Navigation Map + Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white p-4 rounded-2xl border border-slate-200/90 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#0F172A]">
                <MapPin className="w-4 h-4 text-[#2563EB]" /> Route to Customer Site
              </div>
              <button
                type="button"
                onClick={() => setRecenterKey((k) => k + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-slate-200 text-[11px] font-bold text-[#0F172A] hover:bg-slate-100"
              >
                <Crosshair className="w-3 h-3 text-[#2563EB]" /> Recenter
              </button>
            </div>
            <LeafletMapComponent
              customerLocation={{
                lat: Number(booking.latitude) || 11.0168,
                lng: Number(booking.longitude) || 76.9558,
                name: booking.customerAddress || 'Customer Location',
              }}
              providerLocation={gpsTelemetry}
              route={roadRoute?.coordinates || null}
              recenterKey={recenterKey}
              height="420px"
            />
          </div>

          <div className="lg:col-span-5">
            <StatusTimeline currentStatus={booking.status} history={booking.statusHistory || []} />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
