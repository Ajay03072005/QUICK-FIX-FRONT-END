import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  MapPin,
  CheckCircle2,
  List,
  Map as MapIcon,
  ChevronRight,
  LocateFixed,
  Edit3,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import LeafletMapComponent from '../../components/map/LeafletMapComponent';
import LocationPickerMap from '../../components/map/LocationPickerMap';
import { Modal } from '../../components/ui/UiPrimitives';
import StarRating from '../../components/common/StarRating';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/SkeletonLoader';
import { providerApi } from '../../api/providerApi';
import { serviceApi } from '../../api/serviceApi';
import { useBooking } from '../../context/BookingContext';
import { useNotification } from '../../context/NotificationContext';
import {
  distanceKmBetween,
  formatAccuracyBadge,
  getCurrentCoordinates,
  getLastConfirmedLocation,
  reverseGeocodeCoordinates,
} from '../../utils/addressGeocoding';

export default function FindNearbyPage() {
  const [searchParams] = useSearchParams();
  const requestedService =
    searchParams.get('service') || searchParams.get('category') || searchParams.get('query') || '';
  const requestedServiceType = normalizeServiceType(requestedService);
  const initialLocation = searchParams.get('location') || 'your current location';

  const { updateDraft } = useBooking();
  const { showToast } = useNotification();
  const navigate = useNavigate();

  const [providers, setProviders] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [locationError, setLocationError] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [resolvingAddress, setResolvingAddress] = useState(false);
  const [locationAccuracy, setLocationAccuracy] = useState(null);
  const [locationSource, setLocationSource] = useState('');
  const [editingLocation, setEditingLocation] = useState(false);
  const [pendingPinLocation, setPendingPinLocation] = useState(null);
  const [searchRadius, setSearchRadius] = useState(25);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [mobileViewTab, setMobileViewTab] = useState('LIST');
  const [filterAvailability, setFilterAvailability] = useState('ALL');

  const [locationCenter, setLocationCenter] = useState(() => {
    const queryLat = Number(searchParams.get('lat'));
    const queryLng = Number(searchParams.get('lng'));
    const hasQueryCoordinates =
      searchParams.has('lat') &&
      searchParams.has('lng') &&
      Number.isFinite(queryLat) &&
      Number.isFinite(queryLng);
    if (hasQueryCoordinates) return { lat: queryLat, lng: queryLng, name: initialLocation, resolved: true };
    return { lat: null, lng: null, name: initialLocation, resolved: false };
  });

  useEffect(() => {
    serviceApi.getAllServices().then(setCatalog).catch(() => setCatalog([]));
  }, []);

  useEffect(() => {
    if (!locationCenter.resolved) return undefined;
    const controller = new AbortController();
    setResolvingAddress(true);
    fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        locationCenter.lat
      )}&lon=${encodeURIComponent(locationCenter.lng)}&zoom=18&addressdetails=1&accept-language=en`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json', 'Accept-Language': 'en' },
      }
    )
      .then((response) => {
        if (!response.ok) throw new Error(`Reverse geocoding failed with status ${response.status}`);
        return response.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setLocationAddress(data.display_name || '');
        }
      })
      .catch((error) => {
        if (error.name !== 'AbortError' && !controller.signal.aborted) setLocationAddress('');
      })
      .finally(() => {
        if (!controller.signal.aborted) setResolvingAddress(false);
      });
    return () => controller.abort();
  }, [locationCenter.lat, locationCenter.lng, locationCenter.resolved]);

  useEffect(() => {
    if (locationCenter.resolved) return undefined;
    if (!navigator.geolocation) {
      setLocationError('Your browser does not support GPS location. Enter your address manually below.');
      setLoading(false);
      setEditingLocation(true);
      return undefined;
    }

    setLoading(true);
    setLocationError('');
    const savedPin = getLastConfirmedLocation();
    getCurrentCoordinates({
      targetAccuracy: 35,
      goodAccuracy: 85,
      maxWaitMs: 6500,
      onCandidate: (candidate) => {
        if (candidate.accuracy != null && candidate.accuracy > 150) return;
        setLocationSource('device GPS');
        setLocationAccuracy(candidate.accuracy);
        setLocationCenter({
          lat: candidate.latitude,
          lng: candidate.longitude,
          name: 'your current location',
          resolved: true,
        });
      },
    })
      .then((coords) => {
        const isCoarse = coords.accuracy != null && coords.accuracy > 180;
        if (savedPin && isCoarse && distanceKmBetween(savedPin.latitude, savedPin.longitude, coords.latitude, coords.longitude) > 25) {
          setLocationSource('saved pin');
          setLocationAccuracy(null);
          setLocationCenter({
            lat: savedPin.latitude,
            lng: savedPin.longitude,
            name: savedPin.shortLabel || 'pinned location',
            resolved: true,
          });
          setLocationError(
            `Browser returned a coarse ISP signal (${formatAccuracyBadge(coords.accuracy)}). Kept your last confirmed area (${savedPin.shortLabel || 'pinned location'}).`
          );
          return;
        }
        setLocationSource('device GPS');
        setLocationAccuracy(coords.accuracy);
        setLocationCenter({
          lat: coords.latitude,
          lng: coords.longitude,
          name: 'your current location',
          resolved: true,
        });
        if (coords.accuracy != null && coords.accuracy > 250) {
          setLocationError(
            `Approximate network location detected (${formatAccuracyBadge(coords.accuracy)}). Click "Pin / Change Area" to search or drag the pin onto your exact street.`
          );
        }
        reverseGeocodeCoordinates(coords.latitude, coords.longitude)
          .then((address) => setLocationAddress(address.shortLabel || address.displayName || ''))
          .catch(() => setLocationAddress(''));
      })
      .catch(() => {
        if (savedPin) {
          setLocationSource('saved pin');
          setLocationCenter({
            lat: savedPin.latitude,
            lng: savedPin.longitude,
            name: savedPin.shortLabel || 'pinned location',
            resolved: true,
          });
          return;
        }
        setLoading(false);
        setLocationCenter({ lat: null, lng: null, name: 'location unavailable', resolved: false });
        setLocationError('Location permission declined or unavailable. Search or pin your area below.');
        setEditingLocation(true);
      });
    return undefined;
  }, [locationCenter.resolved]);

  useEffect(() => {
    let active = true;
    if (!locationCenter.resolved) {
      setProviders([]);
      setSelectedProvider(null);
      setLoading(false);
      return () => {
        active = false;
      };
    }
    setLoading(true);
    setLoadError('');
    providerApi
      .getNearbyProviders({
        latitude: locationCenter.lat,
        longitude: locationCenter.lng,
        radiusKm: 25,
        serviceType: requestedServiceType,
      })
      .then(async (data) => {
        if (!active) return null;
        if (data.length > 0) {
          setSearchRadius(25);
          return data;
        }
        const expandedData = await providerApi.getNearbyProviders({
          latitude: locationCenter.lat,
          longitude: locationCenter.lng,
          radiusKm: 50,
          serviceType: requestedServiceType,
        });
        if (active) setSearchRadius(expandedData.length > 0 ? 50 : 25);
        return expandedData;
      })
      .then((data) => {
        if (!active || !data) return;
        setProviders(data);
        setSelectedProvider(data[0] || null);
      })
      .catch(() => {
        if (active) setLoadError('Could not load nearby providers. Check connection and try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [locationCenter, requestedServiceType]);

  const selectedService = catalog.find(
    (service) => normalizeServiceType(service.categoryId) === requestedServiceType
  );

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Your browser does not support GPS location.');
      return;
    }
    setLocationError('');
    getCurrentCoordinates({ targetAccuracy: 35, goodAccuracy: 85, maxWaitMs: 6500 })
      .then((coords) => {
        setLocationSource('device GPS');
        setLocationAccuracy(coords.accuracy);
        setLocationCenter({
          lat: coords.latitude,
          lng: coords.longitude,
          name: 'your current location',
          resolved: true,
        });
        if (coords.accuracy != null && coords.accuracy > 250) {
          setLocationError(
            `Approximate location detected (${formatAccuracyBadge(coords.accuracy)}). Use "Pin / Change Area" to drop the pin on your exact spot.`
          );
        }
        reverseGeocodeCoordinates(coords.latitude, coords.longitude)
          .then((address) => setLocationAddress(address.shortLabel || address.displayName || ''))
          .catch(() => setLocationAddress(''));
      })
      .catch(() => {
        setLocationError('Location permission blocked. Search or drag the pin on the map instead.');
        setEditingLocation(true);
      });
  };

  const startEditingLocation = () => {
    setPendingPinLocation(
      locationCenter.resolved
        ? {
            latitude: locationCenter.lat,
            longitude: locationCenter.lng,
            shortLabel: locationAddress || locationCenter.name,
            accuracy: locationAccuracy,
            source: locationSource,
          }
        : null
    );
    setEditingLocation(true);
  };

  const handlePinCandidate = useCallback((picked) => {
    setPendingPinLocation(picked);
  }, []);

  const confirmPinnedArea = () => {
    if (!pendingPinLocation || !Number.isFinite(Number(pendingPinLocation.latitude))) {
      setEditingLocation(false);
      return;
    }
    setLocationError('');
    setLocationAccuracy(pendingPinLocation.accuracy ?? null);
    setLocationSource(pendingPinLocation.source || 'map pin');
    setLocationAddress(pendingPinLocation.shortLabel || pendingPinLocation.displayName || 'Pinned Location');
    setLocationCenter({
      lat: Number(pendingPinLocation.latitude),
      lng: Number(pendingPinLocation.longitude),
      name: pendingPinLocation.shortLabel || 'pinned location',
      resolved: true,
    });
    setEditingLocation(false);
  };

  const handleSelectProviderForBooking = (prov) => {
    if (!selectedService) {
      showToast('Select a service from the catalogue first.', 'info');
      navigate('/services');
      return;
    }
    const distanceCharge = calculateDistanceCharge(prov.distance);
    updateDraft({
      service: selectedService,
      provider: prov,
      distanceKm: prov.distance,
      serviceCharge: selectedService.startingPrice,
      distanceCharge,
    });
    navigate('/customer/select-address');
  };

  const filteredProviders = providers.filter((p) => {
    if (filterAvailability === 'NOW') return p.availability === 'AVAILABLE_NOW';
    return true;
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      {/* Top Location Header */}
      <section className="bg-[#14213D] text-white py-6 border-b border-white/10">
        <div className="container mx-auto px-4 lg:px-8 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold text-[#F59E0B] uppercase tracking-wider">
                Proximity Radar • Radius {searchRadius} km
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Nearby Available Service Providers
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 px-3 py-2 bg-white/10 rounded-xl border border-white/15 text-xs text-slate-200 max-w-sm">
                <MapPin className="w-4 h-4 text-[#F59E0B] shrink-0" />
                <span className="truncate">
                  {resolvingAddress ? 'Resolving address...' : locationAddress || locationCenter.name || initialLocation}
                </span>
              </div>

              <button
                type="button"
                onClick={useCurrentLocation}
                className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-bold text-white transition"
              >
                <LocateFixed className="h-3.5 w-3.5 text-[#60A5FA]" /> Use GPS
              </button>

              <button
                type="button"
                onClick={startEditingLocation}
                className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-bold text-white transition"
              >
                <Edit3 className="h-3.5 w-3.5" /> Pin / Change Area
              </button>

              <button
                type="button"
                onClick={() => setFilterAvailability(filterAvailability === 'NOW' ? 'ALL' : 'NOW')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  filterAvailability === 'NOW'
                    ? 'bg-[#16A34A] text-white'
                    : 'bg-white/10 text-slate-200 border border-white/15 hover:bg-white/20'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Available Now
              </button>
            </div>
          </div>

          {locationError && (
            <p className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200">
              {locationError}
            </p>
          )}

          {locationAccuracy != null && (
            <p className="text-xs text-slate-400">
              Detected via {locationSource || 'GPS'} ({formatAccuracyBadge(locationAccuracy)}).{' '}
              <button type="button" onClick={startEditingLocation} className="font-bold text-[#60A5FA] underline">
                Pin exact spot on map
              </button>
            </p>
          )}
        </div>
      </section>

      <Modal
        open={editingLocation}
        maxWidth="max-w-2xl"
        onClose={() => setEditingLocation(false)}
        title="Pin Your Exact Service Location"
        subtitle="Drag the map under the pin or search your street/landmark for Swiggy-style precision"
      >
        <div className="space-y-4">
          <LocationPickerMap
            initialLatitude={locationCenter.lat}
            initialLongitude={locationCenter.lng}
            autoDetectOnMount={!locationCenter.resolved}
            onSelectLocation={handlePinCandidate}
            height="280px"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingLocation(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#64748B]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmPinnedArea}
              className="px-5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-xs"
            >
              Confirm Pin Location
            </button>
          </div>
        </div>
      </Modal>

      {/* Mobile View Switcher */}
      <div className="md:hidden bg-white border-b border-slate-200 p-2 flex gap-2 sticky top-[68px] z-30">
        <button
          type="button"
          onClick={() => setMobileViewTab('LIST')}
          className={`flex-1 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 ${
            mobileViewTab === 'LIST' ? 'bg-[#14213D] text-white' : 'bg-[#F8FAFC] text-[#64748B]'
          }`}
        >
          <List className="w-4 h-4" /> List ({filteredProviders.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileViewTab('MAP')}
          className={`flex-1 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 ${
            mobileViewTab === 'MAP' ? 'bg-[#14213D] text-white' : 'bg-[#F8FAFC] text-[#64748B]'
          }`}
        >
          <MapIcon className="w-4 h-4" /> Map View
        </button>
      </div>

      {/* Main Split View */}
      <main className="container mx-auto px-4 lg:px-8 py-6 flex-1 animate-fadeIn">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Provider List */}
          <div className={`md:col-span-5 lg:col-span-5 space-y-4 ${mobileViewTab === 'MAP' ? 'hidden md:block' : ''}`}>
            {loadError ? (
              <EmptyState title="Unable to load providers" description={loadError} />
            ) : loading ? (
              <div className="space-y-4">
                <CardSkeleton count={4} />
              </div>
            ) : filteredProviders.length === 0 ? (
              <EmptyState
                title="No nearby providers found"
                description="Try changing your address or expanding to all availability statuses."
                actionLabel="Edit Location"
                onAction={startEditingLocation}
              />
            ) : (
              filteredProviders.map((prov) => {
                const isSelected = selectedProvider?.providerUniqueId === prov.providerUniqueId;
                const isOnline = prov.availability === 'AVAILABLE_NOW';
                const estEta = Math.max(12, Math.round(Number(prov.distance || 3) * 4));

                return (
                  <div
                    key={prov.providerUniqueId || prov.id}
                    onClick={() => setSelectedProvider(prov)}
                    className={`bg-white rounded-2xl p-5 border transition cursor-pointer space-y-4 ${
                      isSelected
                        ? 'border-[#2563EB] ring-2 ring-[#2563EB]/15 shadow-md'
                        : 'border-slate-200/90 hover:border-slate-300 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-[#14213D] text-white flex items-center justify-center font-extrabold text-base shrink-0">
                          {(prov.name || 'P').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-extrabold text-[#0F172A] truncate flex items-center gap-1.5">
                            {prov.name}
                            <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0" />
                          </h3>
                          <p className="text-xs text-[#64748B] truncate">
                            {prov.primaryService || 'Verified Multi-Service Pro'}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                          isOnline
                            ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                            : 'bg-slate-100 text-[#64748B] border-slate-200'
                        }`}
                      >
                        {isOnline ? 'Available' : 'Scheduled'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/60 text-xs">
                      <div>
                        <span className="text-[10px] font-bold text-[#64748B] uppercase block">Rating</span>
                        <StarRating rating={prov.rating || 4.8} />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-[#64748B] uppercase block">Distance</span>
                        <span className="font-bold text-[#0F172A] tabular-nums">
                          {prov.distance != null ? `${Number(prov.distance).toFixed(1)} km` : 'Nearby'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-[#64748B] uppercase block">Arrival ETA</span>
                        <span className="font-bold text-[#2563EB] inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" /> ~{estEta}m
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Link
                        to={`/providers/${prov.providerUniqueId}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-xs font-bold text-[#14213D] hover:text-[#2563EB] hover:underline"
                      >
                        View Full Profile
                      </Link>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectProviderForBooking(prov);
                        }}
                        className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1 transition"
                      >
                        {selectedService ? 'Book Provider' : 'Select Service'} <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Sticky Map Panel */}
          <div className={`md:col-span-7 lg:col-span-7 ${mobileViewTab === 'LIST' ? 'hidden md:block' : ''}`}>
            <div className="sticky top-24 bg-white p-3 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
              {locationCenter.resolved ? (
                <LeafletMapComponent
                  customerLocation={{
                    lat: locationCenter.lat,
                    lng: locationCenter.lng,
                    name: locationCenter.name || initialLocation,
                  }}
                  providers={filteredProviders}
                  selectedProviderId={selectedProvider?.providerUniqueId}
                  onSelectProvider={(prov) => setSelectedProvider(prov)}
                  height="580px"
                />
              ) : (
                <div className="h-[520px] rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <MapPin className="w-10 h-10 text-[#2563EB]" />
                  <h3 className="text-sm font-extrabold text-[#0F172A]">Waiting for service location</h3>
                  <p className="text-xs text-[#64748B] max-w-sm">
                    Allow GPS location or enter your area above to visualize verified providers on the map.
                  </p>
                </div>
              )}

              {selectedProvider && (
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold text-[#0F172A]">{selectedProvider.name}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {selectedProvider.distance != null
                        ? `${Number(selectedProvider.distance).toFixed(1)} km from selected location`
                        : 'Verified specialist'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/providers/${selectedProvider.providerUniqueId}`}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#14213D]"
                    >
                      Profile
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleSelectProviderForBooking(selectedProvider)}
                      className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold"
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function normalizeServiceType(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function calculateDistanceCharge(distance) {
  if (distance <= 2) return 30;
  if (distance <= 5) return 50;
  if (distance <= 10) return 100;
  return 150;
}
