import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  MapPin,
  ChevronRight,
  Calendar,
  ArrowLeft,
  Clock,
  List,
  Map as MapIcon,
  CheckCircle2,
} from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import BookingStepper from '../../components/booking/BookingStepper';
import PriceBreakdown from '../../components/booking/PriceBreakdown';
import StarRating from '../../components/common/StarRating';
import LeafletMapComponent from '../../components/map/LeafletMapComponent';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/SkeletonLoader';
import { useBooking } from '../../context/BookingContext';
import { bookingApi } from '../../api/bookingApi';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';

export default function ProviderSelectionPage() {
  const { bookingDraft, updateDraft, resetDraft } = useBooking();
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [discoveryError, setDiscoveryError] = useState('');
  const [searchAttempt, setSearchAttempt] = useState(0);
  const [stepSubState, setStepSubState] = useState('CHOICE');
  const [viewMode, setViewMode] = useState('SPLIT');
  const [focusedProviderId, setFocusedProviderId] = useState(null);

  const { showToast } = useNotification();
  const { user } = useAuth();
  const navigate = useNavigate();

  const missingService = !bookingDraft.service?.uniqueId;
  const missingAddress = !bookingDraft.address?.uniqueId;
  const missingCoordinates =
    !Number.isFinite(Number(bookingDraft.address?.latitude)) ||
    !Number.isFinite(Number(bookingDraft.address?.longitude));

  useEffect(() => {
    let active = true;
    let timeoutId;
    const loadEligibleProviders = async () => {
      if (missingService || missingAddress || missingCoordinates || !user?.customerUniqueId) {
        setDiscoveryError(
          !user?.customerUniqueId
            ? 'Sign in to your customer account before choosing a provider.'
            : missingService
            ? 'Your selected service is missing. Choose a service to continue.'
            : missingAddress
            ? 'Your service address is missing. Choose an address and appointment time to continue.'
            : 'Your service address has no map coordinates. Update the address before choosing a provider.'
        );
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setDiscoveryError('');
        timeoutId = window.setTimeout(() => {
          if (active) {
            setLoading(false);
            setDiscoveryError('Provider search is taking longer than expected. Please try again.');
          }
        }, 12000);
        const eligible = await bookingApi.findNearbyProviders({
          serviceUniqueId: bookingDraft.service.uniqueId,
          latitude: bookingDraft.address?.latitude,
          longitude: bookingDraft.address?.longitude,
          addressUniqueId: bookingDraft.address?.uniqueId,
          maxDistanceKm: 60,
        });
        if (active) {
          const raw = Array.isArray(eligible) ? eligible : [];
          const withinRadius = raw.filter((p) => Number(p.distance ?? 0) <= 60);
          const list = withinRadius.length > 0 ? withinRadius : raw;
          setProviders(list);
          if (list[0]) setFocusedProviderId(list[0].providerUniqueId);
          setDiscoveryError('');
        }
      } catch (error) {
        if (active) {
          const serverMessage = error.response?.data?.message || error.response?.data?.error;
          setDiscoveryError(
            serverMessage || 'Unable to find eligible providers for this service and location. Please try again.'
          );
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (active) setLoading(false);
      }
    };
    loadEligibleProviders();
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [
    bookingDraft.service?.uniqueId,
    bookingDraft.address?.uniqueId,
    bookingDraft.address?.latitude,
    bookingDraft.address?.longitude,
    bookingDraft.bookingDate,
    bookingDraft.bookingTime,
    user?.customerUniqueId,
    searchAttempt,
  ]);

  const retryProviderSearch = () => setSearchAttempt((attempt) => attempt + 1);

  const recoverFromDiscoveryError = () => {
    if (!user?.customerUniqueId) navigate('/customer/login');
    else if (missingService) navigate('/customer/find-service');
    else if (missingAddress || missingCoordinates) navigate('/customer/select-address');
    else retryProviderSearch();
  };

  useEffect(() => {
    if (!loading && (missingService || missingAddress)) {
      const redirectTimer = window.setTimeout(() => {
        navigate(missingService ? '/customer/find-service' : '/customer/select-address', { replace: true });
      }, 3000);
      return () => window.clearTimeout(redirectTimer);
    }
    return undefined;
  }, [loading, missingService, missingAddress, navigate]);

  const handleSelectProvider = (prov) => {
    const distance = Number(prov.distance ?? calculateDistance(bookingDraft.address, prov));
    if (!Number.isFinite(distance)) {
      showToast('Provider matching requires valid coordinates.', 'error');
      return;
    }
    if (distance > 150) {
      showToast('This provider is more than 150 km away. Choose a closer specialist.', 'error');
      return;
    }
    const serviceCharge = Number(
      bookingDraft.serviceCharge && bookingDraft.serviceCharge > 0
        ? bookingDraft.serviceCharge
        : prov.servicePrice && prov.servicePrice > 0
        ? prov.servicePrice
        : bookingDraft.service?.startingPrice && bookingDraft.service.startingPrice > 0
        ? bookingDraft.service.startingPrice
        : 300
    );
    const distanceCharge = calculateDistanceCharge(distance);
    updateDraft({
      provider: prov,
      distanceKm: distance,
      serviceCharge,
      distanceCharge,
    });
    setStepSubState('REVIEW');
  };

  const handleDiscardDraft = async () => {
    if (bookingDraft.bookingUniqueId) {
      try {
        await bookingApi.deleteBooking(bookingDraft.bookingUniqueId);
      } catch {
        // ignore
      }
    }
    resetDraft();
    showToast('Booking draft discarded.', 'info');
    navigate('/customer/dashboard');
  };

  const handleConfirmBooking = async () => {
    if (!bookingDraft.provider?.providerUniqueId) {
      showToast('Please select a provider to continue.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      let pricingSelection = bookingDraft.pricingSelection;
      if (!pricingSelection && bookingDraft.service?.uniqueId) {
        pricingSelection = {
          serviceUniqueId: bookingDraft.service.uniqueId,
          packageId: null,
          selectedOptions: [],
          quantities: [],
        };
      }

      const payload = {
        serviceUniqueId: bookingDraft.service?.uniqueId,
        addressUniqueId: bookingDraft.address?.uniqueId,
        addressLine1: bookingDraft.address?.addressLine1,
        addressLine2: bookingDraft.address?.addressLine2,
        city: bookingDraft.address?.city,
        state: bookingDraft.address?.state,
        country: bookingDraft.address?.country,
        postalCode: bookingDraft.address?.postalCode,
        latitude: bookingDraft.address?.latitude,
        longitude: bookingDraft.address?.longitude,
        recipientName: user?.name,
        recipientPhone: user?.phone,
        bookingDate: bookingDraft.bookingDate,
        bookingTime: toBackendTime(bookingDraft.bookingTime),
        providerUniqueId: bookingDraft.provider.providerUniqueId,
        pricingSelection,
      };

      const result = await bookingApi.createBooking(user.customerUniqueId, payload);
      resetDraft();
      showToast('Booking Request Sent!', 'success');
      navigate('/customer/booking-confirmation', { state: { booking: result } });
    } catch {
      showToast('Booking failed to submit. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 space-y-6 animate-fadeIn">
        <BookingStepper currentStep={stepSubState === 'CHOICE' ? 4 : 5} />

        {stepSubState === 'CHOICE' ? (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
                  Choose a Verified Nearby Provider
                </h1>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Service: <strong className="text-[#0F172A]">{bookingDraft.service?.name}</strong> •{' '}
                  {bookingDraft.address?.city || 'Your location'} ({bookingDraft.bookingDate})
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="bg-white border border-slate-200 p-1 rounded-xl flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('SPLIT')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                      viewMode === 'SPLIT' ? 'bg-[#14213D] text-white' : 'text-[#64748B]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" /> Split
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('MAP')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                      viewMode === 'MAP' ? 'bg-[#14213D] text-white' : 'text-[#64748B]'
                    }`}
                  >
                    <MapIcon className="w-3.5 h-3.5" /> Map
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/customer/select-address')}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#0F172A] hover:bg-slate-50"
                >
                  Change Address
                </button>
              </div>
            </div>

            {discoveryError ? (
              <EmptyState
                title="Provider search interrupted"
                description={discoveryError}
                actionLabel="Retry / Recover"
                onAction={recoverFromDiscoveryError}
              />
            ) : loading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <CardSkeleton count={6} />
              </div>
            ) : providers.length === 0 ? (
              <EmptyState
                title="No eligible providers nearby right now"
                description="Try adjusting your service address or checking another time slot."
                actionLabel="Change Address or Slot"
                onAction={() => navigate('/customer/select-address')}
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Provider Cards */}
                <div
                  className={`${
                    viewMode === 'MAP' ? 'hidden lg:block lg:col-span-5' : 'lg:col-span-6'
                  } space-y-4`}
                >
                  {providers.map((prov) => {
                    const dist = Number(prov.distance ?? calculateDistance(bookingDraft.address, prov) ?? 3);
                    const estEta = Math.max(12, Math.round(dist * 4));
                    const serviceCharge = Number(
                      bookingDraft.serviceCharge || prov.servicePrice || bookingDraft.service?.startingPrice || 300
                    );
                    const distCharge = calculateDistanceCharge(dist);
                    const estTotal = serviceCharge + distCharge;
                    const isFocused = focusedProviderId === prov.providerUniqueId;

                    return (
                      <div
                        key={prov.providerUniqueId}
                        onMouseEnter={() => setFocusedProviderId(prov.providerUniqueId)}
                        className={`bg-white rounded-2xl p-5 border transition space-y-4 ${
                          isFocused
                            ? 'border-[#2563EB] ring-2 ring-[#2563EB]/15 shadow-md'
                            : 'border-slate-200/90 shadow-xs'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-12 h-12 rounded-2xl bg-[#14213D] text-white flex items-center justify-center font-extrabold text-base shrink-0">
                              {(prov.name || prov.providerName || 'P').charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-sm sm:text-base font-extrabold text-[#0F172A] truncate flex items-center gap-1.5">
                                {prov.name || prov.providerName}
                                <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0" />
                              </h3>
                              <div className="flex items-center gap-2 text-xs text-[#64748B] mt-0.5">
                                <StarRating rating={prov.rating || 4.8} reviewCount={prov.completedJobs || 0} />
                                <span>•</span>
                                <span className="font-semibold text-[#16A34A]">
                                  {prov.availability === 'AVAILABLE_NOW' ? 'Available Now' : 'Verified Pro'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-[10px] font-bold uppercase text-[#64748B] block">Est. Total</span>
                            <span className="text-lg font-extrabold text-[#14213D] tabular-nums">₹{estTotal}</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/70 text-xs">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-[#64748B] block">Distance</span>
                            <span className="font-bold text-[#0F172A] tabular-nums">{dist.toFixed(1)} km</span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-[#64748B] block">Arrival ETA</span>
                            <span className="font-bold text-[#2563EB] inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3 h-3" /> ~{estEta} mins
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-[#64748B] block">Travel Fee</span>
                            <span className="font-bold text-[#0F172A] tabular-nums">₹{distCharge}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectProvider(prov)}
                          className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold transition flex items-center justify-center gap-1.5"
                        >
                          Select & Review Booking <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Live Proximity Map */}
                <div className={viewMode === 'MAP' ? 'lg:col-span-7' : 'lg:col-span-6'}>
                  <div className="sticky top-24 bg-white p-3 rounded-2xl border border-slate-200/90 shadow-sm">
                    <LeafletMapComponent
                      customerLocation={{
                        lat: Number(bookingDraft.address.latitude),
                        lng: Number(bookingDraft.address.longitude),
                        name: bookingDraft.address.addressLine1,
                      }}
                      providers={providers}
                      selectedProviderId={focusedProviderId}
                      onSelectProvider={(prov) => handleSelectProvider(prov)}
                      height="520px"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* REVIEW & CONFIRM VIEW */
          <div className="max-w-3xl mx-auto space-y-6">
            <button
              type="button"
              onClick={() => setStepSubState('CHOICE')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#2563EB]"
            >
              <ArrowLeft className="w-4 h-4" /> Choose Another Provider
            </button>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                    Final Review
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
                    Confirm Your Service Request
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#16A34A] text-xs font-bold border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Ready to Dispatch
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-[#64748B]">Service & Schedule</span>
                  <p className="text-sm font-extrabold text-[#0F172A]">{bookingDraft.service?.name}</p>
                  <p className="text-[#64748B] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#2563EB]" /> {bookingDraft.bookingDate} • {bookingDraft.bookingTime}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-[#64748B]">Assigned Technician</span>
                  <p className="text-sm font-extrabold text-[#0F172A]">
                    {bookingDraft.provider?.name || bookingDraft.provider?.providerName}
                  </p>
                  <p className="text-[#64748B] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#F59E0B]" /> {bookingDraft.distanceKm} km away
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-xs">
                <span className="text-[10px] font-bold uppercase text-[#64748B] block mb-1">Service Address</span>
                <p className="font-semibold text-[#0F172A]">
                  {bookingDraft.address?.addressLine1}, {bookingDraft.address?.addressLine2 ? `${bookingDraft.address.addressLine2}, ` : ''}
                  {bookingDraft.address?.city}, {bookingDraft.address?.state} – {bookingDraft.address?.postalCode}
                </p>
              </div>

              <PriceBreakdown
                serviceCharge={bookingDraft.serviceCharge}
                distanceKm={bookingDraft.distanceKm}
                distanceCharge={bookingDraft.distanceCharge}
                totalPrice={
                  Number(bookingDraft.serviceCharge || 0) + Number(bookingDraft.distanceCharge || 0)
                }
              />

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleDiscardDraft}
                  className="px-5 py-3.5 rounded-xl border border-slate-200 text-xs font-bold text-[#64748B] hover:bg-slate-50"
                >
                  Discard Draft
                </button>
                <button
                  type="button"
                  onClick={handleConfirmBooking}
                  disabled={submitting}
                  className="flex-1 py-3.5 bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white font-extrabold text-sm rounded-xl shadow-md shadow-[#16A34A]/20 transition active:scale-[0.98]"
                >
                  {submitting ? 'Submitting Booking Request...' : 'Confirm & Send Booking Request'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

function calculateDistance(address, provider) {
  const addressLatitude = Number(address?.latitude);
  const addressLongitude = Number(address?.longitude);
  const providerLatitude = Number(provider?.latitude);
  const providerLongitude = Number(provider?.longitude);
  if (![addressLatitude, addressLongitude, providerLatitude, providerLongitude].every(Number.isFinite)) {
    return null;
  }
  const latDistance = ((providerLatitude - addressLatitude) * Math.PI) / 180;
  const lonDistance = ((providerLongitude - addressLongitude) * Math.PI) / 180;
  const a =
    Math.sin(latDistance / 2) ** 2 +
    Math.cos((addressLatitude * Math.PI) / 180) *
      Math.cos((providerLatitude * Math.PI) / 180) *
      Math.sin(lonDistance / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100;
}

function calculateDistanceCharge(distance) {
  if (distance <= 2) return 30;
  if (distance <= 5) return 50;
  if (distance <= 10) return 100;
  return 150;
}

function toBackendTime(timeSlot) {
  const match = timeSlot?.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return undefined;
  let hour = Number(match[1]);
  if (match[3].toUpperCase() === 'PM' && hour !== 12) hour += 12;
  if (match[3].toUpperCase() === 'AM' && hour === 12) hour = 0;
  return `${String(hour).padStart(2, '0')}:${match[2]}:00`;
}
