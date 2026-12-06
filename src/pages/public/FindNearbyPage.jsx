import React, { useState, useEffect } from 'react';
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
import StarRating from '../../components/common/StarRating';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/SkeletonLoader';
import { providerApi } from '../../api/providerApi';
import { serviceApi } from '../../api/serviceApi';
import { useBooking } from '../../context/BookingContext';
import { useNotification } from '../../context/NotificationContext';
import { getCurrentCoordinates, reverseGeocodeCoordinates } from '../../utils/addressGeocoding';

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
  const [locationDraft, setLocationDraft] = useState({ lat: '', lng: '' });
  const [addressDraft, setAddressDraft] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);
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
      )}&lon=${encodeURIComponent(locationCenter.lng)}&zoom=18&addressdetails=1`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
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
    getCurrentCoordinates()
      .then((coords) => {
        setLocationSource('device GPS');
        setLocationAccuracy(coords.accuracy);
        setLocationCenter({
          lat: coords.latitude,
          lng: coords.longitude,
          name: 'your current location',
          resolved: true,
        });
        reverseGeocodeCoordinates(coords.latitude, coords.longitude)
          .then((address) => setLocationAddress(address.displayName || ''))
          .catch(() => setLocationAddress(''));
      })
      .catch((error) => {
        setLoading(false);
        setLocationCenter({ lat: null, lng: null, name: 'location unavailable', resolved: false });
        setLocationError(
          error.message.includes('accuracy')
            ? 'Your device returned an approximate location. Edit address below for accurate results.'
            : 'Location permission was declined. Enter your area or allow GPS to discover nearby pros.'
        );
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
    getCurrentCoordinates()
      .then((coords) => {
        setLocationSource('device GPS');
        setLocationAccuracy(coords.accuracy);
        setLocationCenter({
          lat: coords.latitude,
          lng: coords.longitude,
          name: 'your current location',
          resolved: true,
        });
        reverseGeocodeCoordinates(coords.latitude, coords.longitude)
          .then((address) => setLocationAddress(address.displayName || ''))
          .catch(() => setLocationAddress(''));
      })
      .catch((error) => {
        setLocationCenter({ lat: null, lng: null, name: 'location unavailable', resolved: false });
        setProviders([]);
        setLocationError(
          error.message.includes('accuracy')
            ? 'Low GPS accuracy detected. Enter your area manually below.'
            : 'Location permission blocked. Enter your area manually below.'
        );
        setEditingLocation(true);
      });
  };

  const startEditingLocation = () => {
    setLocationDraft({
      lat: locationCenter.lat == null ? '' : String(locationCenter.lat),
      lng: locationCenter.lng == null ? '' : String(locationCenter.lng),
    });
    setAddressDraft(locationAddress || locationCenter.name || '');
    setEditingLocation(true);
  };

  const applyEditedLocation = async () => {
    if (addressDraft.trim() && addressDraft.trim() !== locationAddress) {
      setSavingAddress(true);
      setLocationError('');
      try {
        const normalizedAddress = addressDraft
          .trim()
          .replace(/\bTamilnadu\b/gi, 'Tamil Nadu')
          .replace(/\bTuticorin\b/gi, 'Thoothukudi');
        const postalCode = normalizedAddress.match(/\b\d{6}\b/)?.[0];
        const city = normalizedAddress.match(/Thoothukudi/i)?.[0] || '';
        const queries = [
          normalizedAddress,
          city ? `${city}, Tamil Nadu, India` : '',
          postalCode && city ? `${postalCode}, ${city}, Tamil Nadu, India` : '',
          postalCode ? `${postalCode}, Tamil Nadu, India` : '',
        ].filter((query, index, all) => query && all.indexOf(query) === index);
        let result = null;
        for (const query of queries) {
          const params = new URLSearchParams({
            format: 'jsonv2',
            limit: '1',
            countrycodes: 'in',
            addressdetails: '1',
            q: query,
          });
          const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
            headers: { Accept: 'application/json' },
          });
          if (!response.ok) throw new Error(`Address lookup failed with status ${response.status}`);
          const results = await response.json();
          if (results[0]) {
            result = results[0];
            break;
          }
        }
        if (!result) {
          setLocationError('Address not found. Include PIN code and city or use coordinates.');
          return;
        }
        setLocationAccuracy(null);
        setLocationAddress(result.display_name || addressDraft.trim());
        setLocationCenter({
          lat: Number(result.lat),
          lng: Number(result.lon),
          name: result.display_name || addressDraft.trim(),
          resolved: true,
        });
        setEditingLocation(false);
        return;
      } catch {
        setLocationError('Could not look up that address. Try again or enter coordinates.');
        return;
      } finally {
        setSavingAddress(false);
      }
    }

    const lat = Number(locationDraft.lat);
    const lng = Number(locationDraft.lng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      setLocationError('Enter valid coordinates: latitude (-90 to 90), longitude (-180 to 180).');
      return;
    }
    setLocationError('');
    setLocationAccuracy(null);
    setLocationCenter({ lat, lng, name: 'edited location', resolved: true });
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
                <Edit3 className="h-3.5 w-3.5" /> Change Area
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

          {locationAccuracy != null && !editingLocation && (
            <p className="text-xs text-slate-400">
              Detected via {locationSource || 'GPS'} (±{Math.round(locationAccuracy)}m).{' '}
              <button type="button" onClick={startEditingLocation} className="font-bold text-[#60A5FA] underline">
                Refine location
              </button>
            </p>
          )}

          {editingLocation && (
            <div className="rounded-2xl border border-white/15 bg-white/8 p-4 space-y-3 animate-dropdown-in">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={addressDraft}
                  onChange={(e) => setAddressDraft(e.target.value)}
                  placeholder="Enter street, area, city, or PIN code..."
                  className="flex-1 rounded-xl border border-white/20 bg-[#0F172A] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
                <button
                  type="button"
                  onClick={applyEditedLocation}
                  disabled={savingAddress}
                  className="rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50 shrink-0"
                >
                  {savingAddress ? 'Searching...' : 'Apply Address'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span>Coordinates:</span>
                <input
                  type="number"
                  step="any"
                  placeholder="Lat"
                  value={locationDraft.lat}
                  onChange={(e) => setLocationDraft((c) => ({ ...c, lat: e.target.value }))}
                  className="w-28 rounded-lg border border-white/20 bg-[#0F172A] px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Lng"
                  value={locationDraft.lng}
                  onChange={(e) => setLocationDraft((c) => ({ ...c, lng: e.target.value }))}
                  className="w-28 rounded-lg border border-white/20 bg-[#0F172A] px-2.5 py-1.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const lat = Number(locationDraft.lat);
                    const lng = Number(locationDraft.lng);
                    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
                      setLocationError('Enter valid numeric latitude and longitude.');
                      return;
                    }
                    setLocationError('');
                    setLocationAccuracy(null);
                    setLocationCenter({ lat, lng, name: 'edited coordinates', resolved: true });
                    setEditingLocation(false);
                  }}
                  className="rounded-lg border border-[#60A5FA]/40 px-3 py-1.5 text-xs font-bold text-[#60A5FA] hover:bg-white/10"
                >
                  Apply Coords
                </button>
                <button
                  type="button"
                  onClick={() => setEditingLocation(false)}
                  className="ml-auto text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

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
