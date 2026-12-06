import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import { LocateFixed, Search, Loader2, Navigation2, X, AlertTriangle } from 'lucide-react';
import { useCity } from '../../context/CityContext';
import {
  classifyGpsAccuracy,
  distanceKmBetween,
  formatAccuracyBadge,
  getCurrentCoordinates,
  getLastConfirmedLocation,
  reverseGeocodeCoordinates,
  saveLastConfirmedLocation,
  searchPlaceSuggestions,
} from '../../utils/addressGeocoding';

const FALLBACK_COORDS = { lat: 11.0168, lng: 76.9558 };
const SHARP_GPS_ACCURACY_M = 150;

export default function LocationPickerMap({
  initialLatitude = null,
  initialLongitude = null,
  autoDetectOnMount = false,
  onSelectLocation,
  height = '240px',
}) {
  const { cityMeta } = useCity();
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const accuracyCircleRef = useRef(null);
  const geocodeTimerRef = useRef(null);
  const geocodeAbortRef = useRef(null);
  const suppressNextMoveRef = useRef(false);
  const onSelectRef = useRef(onSelectLocation);
  const mountedAutoRef = useRef(false);

  const hasInitial =
    Number.isFinite(Number(initialLatitude)) && Number.isFinite(Number(initialLongitude));

  const getPreferredStartingCoords = () => {
    if (hasInitial) {
      return { lat: Number(initialLatitude), lng: Number(initialLongitude), source: 'saved' };
    }
    const lastPin = getLastConfirmedLocation();
    if (lastPin) {
      return { lat: lastPin.latitude, lng: lastPin.longitude, source: 'saved' };
    }
    if (Number.isFinite(Number(cityMeta?.lat)) && Number.isFinite(Number(cityMeta?.lng))) {
      return { lat: Number(cityMeta.lat), lng: Number(cityMeta.lng), source: 'default' };
    }
    return { ...FALLBACK_COORDS, source: 'default' };
  };

  const initialSeed = getPreferredStartingCoords();

  const [dragging, setDragging] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [resolvingPin, setResolvingPin] = useState(false);
  const [accuracy, setAccuracy] = useState(null);
  const [pinSource, setPinSource] = useState(initialSeed.source);
  const [pinSummary, setPinSummary] = useState('Move map or search to set your exact pin');
  const [gpsWarning, setGpsWarning] = useState('');
  const [rejectedCoarseFix, setRejectedCoarseFix] = useState(null);
  const [pinnedCoords, setPinnedCoords] = useState({
    lat: initialSeed.lat,
    lng: initialSeed.lng,
  });

  // Place search autocomplete state
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelectLocation;
  }, [onSelectLocation]);

  const clearAccuracyCircle = useCallback(() => {
    if (accuracyCircleRef.current && mapRef.current) {
      mapRef.current.removeLayer(accuracyCircleRef.current);
      accuracyCircleRef.current = null;
    }
  }, []);

  const drawAccuracyCircle = useCallback((lat, lng, radiusMeters) => {
    const map = mapRef.current;
    if (!map || !Number.isFinite(Number(radiusMeters)) || radiusMeters <= 0) return;
    if (accuracyCircleRef.current) {
      accuracyCircleRef.current.setLatLng([lat, lng]);
      accuracyCircleRef.current.setRadius(radiusMeters);
    } else {
      accuracyCircleRef.current = L.circle([lat, lng], {
        radius: radiusMeters,
        color: '#2563EB',
        weight: 1.5,
        fillColor: '#3B82F6',
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(map);
    }
  }, []);

  const reverseLookupAt = useCallback(async (lat, lng, sourceTag, accMeters = null) => {
    if (geocodeAbortRef.current) {
      geocodeAbortRef.current.abort();
    }
    const controller = new AbortController();
    geocodeAbortRef.current = controller;
    setResolvingPin(true);
    try {
      const parsed = await reverseGeocodeCoordinates(lat, lng, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setPinSummary(parsed.shortLabel || parsed.displayName || 'Pinned Location');
      if (sourceTag === 'map-pin' || sourceTag === 'search' || (accMeters != null && accMeters <= SHARP_GPS_ACCURACY_M)) {
        saveLastConfirmedLocation({
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
          shortLabel: parsed.shortLabel,
          city: parsed.city,
          state: parsed.state,
        });
      }
      if (typeof onSelectRef.current === 'function') {
        onSelectRef.current({
          ...parsed,
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
          accuracy: accMeters,
          quality: classifyGpsAccuracy(accMeters),
          source: sourceTag,
        });
      }
    } catch (error) {
      if (error?.name === 'AbortError' || controller.signal.aborted) return;
      setPinSummary(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      if (typeof onSelectRef.current === 'function') {
        onSelectRef.current({
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
          accuracy: accMeters,
          quality: classifyGpsAccuracy(accMeters),
          source: sourceTag,
        });
      }
    } finally {
      if (!controller.signal.aborted) {
        setResolvingPin(false);
      }
    }
  }, []);

  const applyGpsFixToMap = useCallback(
    async (coords) => {
      const map = mapRef.current;
      setGpsWarning('');
      setRejectedCoarseFix(null);
      setAccuracy(coords.accuracy);
      setPinSource('gps');
      setPinnedCoords({ lat: coords.latitude, lng: coords.longitude });
      if (map) {
        const finalZoom =
          coords.accuracy != null && coords.accuracy <= 60
            ? 18
            : coords.accuracy != null && coords.accuracy <= 250
            ? 17
            : 15;
        suppressNextMoveRef.current = true;
        map.flyTo([coords.latitude, coords.longitude], finalZoom, { animate: true, duration: 0.55 });
        drawAccuracyCircle(coords.latitude, coords.longitude, coords.accuracy);
      }
      await reverseLookupAt(coords.latitude, coords.longitude, 'gps', coords.accuracy);
    },
    [drawAccuracyCircle, reverseLookupAt]
  );

  const detectAccurateGps = useCallback(
    async ({ silentAuto = false } = {}) => {
      if (!navigator.geolocation) {
        if (!silentAuto) setPinSummary('Browser GPS unavailable — search or drag map to pin');
        return;
      }
      setDetectingGps(true);
      setGpsWarning('');
      setRejectedCoarseFix(null);
      if (!silentAuto) {
        setPinSummary('Acquiring sharp GPS lock...');
      }

      try {
        const coords = await getCurrentCoordinates({
          targetAccuracy: 35,
          goodAccuracy: 85,
          maxWaitMs: 6500,
          onCandidate: (fix) => {
            // Do not jump the map on coarse IP/network signals (>150m) until verified
            if (fix.accuracy != null && fix.accuracy > SHARP_GPS_ACCURACY_M) return;
            const map = mapRef.current;
            if (!map) return;
            setAccuracy(fix.accuracy);
            setPinSource('gps');
            setPinnedCoords({ lat: fix.latitude, lng: fix.longitude });
            const targetZoom = fix.accuracy != null && fix.accuracy <= 60 ? 18 : 17;
            suppressNextMoveRef.current = true;
            map.setView([fix.latitude, fix.longitude], targetZoom, { animate: true });
            drawAccuracyCircle(fix.latitude, fix.longitude, fix.accuracy);
          },
        });

        const isCoarse = coords.accuracy != null && coords.accuracy > SHARP_GPS_ACCURACY_M;
        const lastConfirmed = getLastConfirmedLocation();
        const farFromSaved =
          lastConfirmed &&
          distanceKmBetween(
            lastConfirmed.latitude,
            lastConfirmed.longitude,
            coords.latitude,
            coords.longitude
          ) > 25;

        // Protect against laptop/ISP IP geolocation bouncing 200-300km away (e.g. Tuticorin -> Karumathampatti ±500m)
        if ((silentAuto && isCoarse) || (isCoarse && farFromSaved)) {
          setRejectedCoarseFix(coords);
          setGpsWarning(
            `Browser returned an approximate network/IP location (${formatAccuracyBadge(
              coords.accuracy
            )}) instead of real device GPS. Search your street or city above to pin your exact spot.`
          );
          if (!silentAuto && !lastConfirmed) {
            setPinSummary('Search your area or drag map pin below');
          }
          return;
        }

        await applyGpsFixToMap(coords);
      } catch {
        if (!silentAuto) {
          setPinSummary('GPS permission blocked — search area or drag map pin');
        }
      } finally {
        setDetectingGps(false);
      }
    },
    [applyGpsFixToMap, drawAccuracyCircle]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return undefined;

    const map = L.map(mapContainerRef.current, {
      center: [initialSeed.lat, initialSeed.lng],
      zoom: initialSeed.source === 'saved' ? 18 : 13,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN?.trim();
    const tileUrl = mapboxToken
      ? `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/256/{z}/{x}/{y}@2x?access_token=${mapboxToken}`
      : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

    L.tileLayer(tileUrl, {
      attribution: mapboxToken ? '&copy; Mapbox &copy; OSM' : '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    map.on('movestart', () => {
      if (!suppressNextMoveRef.current) {
        setDragging(true);
      }
    });

    map.on('move', () => {
      const c = map.getCenter();
      setPinnedCoords({ lat: c.lat, lng: c.lng });
    });

    map.on('moveend', () => {
      setDragging(false);
      if (suppressNextMoveRef.current) {
        suppressNextMoveRef.current = false;
        return;
      }
      const center = map.getCenter();
      setPinSource('map-pin');
      setAccuracy(null);
      clearAccuracyCircle();

      if (geocodeTimerRef.current) {
        window.clearTimeout(geocodeTimerRef.current);
      }
      geocodeTimerRef.current = window.setTimeout(() => {
        reverseLookupAt(center.lat, center.lng, 'map-pin', null);
      }, 650);
    });

    mapRef.current = map;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => map.invalidateSize({ animate: false }))
        : null;
    if (resizeObserver) resizeObserver.observe(mapContainerRef.current);

    const initTimer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 150);

    return () => {
      window.clearTimeout(initTimer);
      if (geocodeTimerRef.current) window.clearTimeout(geocodeTimerRef.current);
      if (geocodeAbortRef.current) geocodeAbortRef.current.abort();
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      accuracyCircleRef.current = null;
    };
  }, []);

  // Re-center if external coordinates update (e.g., switching edited address)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (hasInitial) {
      const lat = Number(initialLatitude);
      const lng = Number(initialLongitude);
      const cur = map.getCenter();
      if (Math.abs(cur.lat - lat) > 0.0002 || Math.abs(cur.lng - lng) > 0.0002) {
        suppressNextMoveRef.current = true;
        map.setView([lat, lng], 17, { animate: true });
        setPinnedCoords({ lat, lng });
      }
    }
  }, [hasInitial, initialLatitude, initialLongitude]);

  // Auto-detect GPS only when opened fresh with no coordinates (and ignore coarse ISP jumps)
  useEffect(() => {
    if (autoDetectOnMount && !hasInitial && !mountedAutoRef.current) {
      mountedAutoRef.current = true;
      detectAccurateGps({ silentAuto: true });
    }
  }, [autoDetectOnMount, hasInitial, detectAccurateGps]);

  // Debounced place search autocomplete
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setSearching(false);
      return undefined;
    }
    const controller = new AbortController();
    setSearching(true);
    const shouldBiasToPin = pinSource === 'saved' || pinSource === 'map-pin' || pinSource === 'search';
    const timer = window.setTimeout(() => {
      searchPlaceSuggestions(trimmed, {
        nearLat: shouldBiasToPin ? pinnedCoords.lat : null,
        nearLng: shouldBiasToPin ? pinnedCoords.lng : null,
        limit: 6,
        signal: controller.signal,
      })
        .then((items) => {
          if (!controller.signal.aborted) {
            setSuggestions(items);
            setShowSuggestions(true);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setSuggestions([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, pinSource, pinnedCoords.lat, pinnedCoords.lng]);

  const pickSuggestion = (item) => {
    const map = mapRef.current;
    setShowSuggestions(false);
    setGpsWarning('');
    setRejectedCoarseFix(null);
    setSearchQuery(item.title || item.displayName);
    setPinSource('search');
    setAccuracy(null);
    clearAccuracyCircle();
    setPinnedCoords({ lat: item.latitude, lng: item.longitude });
    setPinSummary(item.title || item.displayName);
    saveLastConfirmedLocation({
      latitude: Number(item.latitude.toFixed(6)),
      longitude: Number(item.longitude.toFixed(6)),
      shortLabel: item.title || item.displayName,
      city: item.parsed?.city || '',
      state: item.parsed?.state || '',
    });

    if (map) {
      suppressNextMoveRef.current = true;
      map.flyTo([item.latitude, item.longitude], 17, { animate: true, duration: 0.6 });
    }
    if (typeof onSelectRef.current === 'function') {
      onSelectRef.current({
        ...(item.parsed || {}),
        latitude: Number(item.latitude.toFixed(6)),
        longitude: Number(item.longitude.toFixed(6)),
        accuracy: null,
        quality: 'precise',
        source: 'search',
      });
    }
  };

  const accuracyQuality = classifyGpsAccuracy(accuracy);
  const accuracyText = formatAccuracyBadge(accuracy);

  return (
    <div className="space-y-2">
      {/* Place Search Box (Swiggy/Rapido-style) */}
      <div className="relative z-20">
        <div className="flex items-center gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2563EB] transition">
          <Search className="w-4 h-4 text-[#64748B] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search building, street, landmark, or area..."
            className="w-full bg-transparent text-xs font-medium text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
          />
          {searching ? (
            <Loader2 className="w-3.5 h-3.5 text-[#2563EB] animate-spin shrink-0" />
          ) : (
            searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSuggestions([]);
                  setShowSuggestions(false);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )
          )}
        </div>

        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-48 overflow-y-auto z-30">
            {suggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => pickSuggestion(item)}
                className="w-full text-left px-3.5 py-2.5 hover:bg-blue-50/70 border-b last:border-b-0 border-slate-100 transition"
              >
                <p className="text-xs font-bold text-[#0F172A] truncate">{item.title}</p>
                <p className="text-[11px] text-[#64748B] truncate mt-0.5">{item.subtitle}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Center-Pin Map */}
      <div
        className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-xs bg-slate-100"
        style={{ height }}
      >
        <div ref={mapContainerRef} className="w-full h-full" />

        {/* Fixed Center Pin Overlay (Swiggy / Rapido technique) */}
        <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center">
          <div className="relative flex flex-col items-center -translate-y-4">
            <div
              className={`mb-1.5 px-2.5 py-1 rounded-full bg-[#14213D] text-white text-[10px] font-bold shadow-lg whitespace-nowrap transition-opacity duration-150 ${
                dragging ? 'opacity-100' : 'opacity-90'
              }`}
            >
              {dragging
                ? 'Release to pin location'
                : resolvingPin
                ? 'Reading address...'
                : 'Service location pin'}
            </div>
            <div
              className={`w-9 h-9 rounded-full bg-[#2563EB] border-3 border-white shadow-xl flex items-center justify-center text-white transition-transform duration-150 ${
                dragging ? '-translate-y-2 scale-110' : 'translate-y-0 scale-100'
              }`}
            >
              <Navigation2 className="w-4 h-4 fill-white rotate-45" />
            </div>
            <div className="w-1 h-2.5 bg-[#14213D] rounded-b-full -mt-0.5" />
            <div
              className={`rounded-full bg-[#0F172A]/35 transition-all duration-150 mt-0.5 ${
                dragging ? 'w-3 h-1 opacity-50' : 'w-4 h-1.5 opacity-80'
              }`}
            />
          </div>
        </div>

        {/* Floating Use Accurate GPS Button */}
        <button
          type="button"
          onClick={() => detectAccurateGps({ silentAuto: false })}
          disabled={detectingGps}
          className="absolute bottom-3 left-3 z-[400] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 shadow-lg text-xs font-bold text-[#14213D] transition active:scale-[0.98] disabled:opacity-70"
        >
          {detectingGps ? (
            <Loader2 className="w-3.5 h-3.5 text-[#2563EB] animate-spin" />
          ) : (
            <LocateFixed className="w-3.5 h-3.5 text-[#2563EB]" />
          )}
          {detectingGps ? 'Refining GPS...' : 'Use Current GPS'}
        </button>
      </div>

      {gpsWarning && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-[#92400E]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#D97706]" />
            {gpsWarning}
          </span>
          {rejectedCoarseFix && (
            <button
              type="button"
              onClick={() => applyGpsFixToMap(rejectedCoarseFix)}
              className="font-bold underline text-[#B45309] shrink-0"
            >
              Jump anyway
            </button>
          )}
        </div>
      )}

      {/* Pin Feedback + GPS Accuracy Quality Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-[11px]">
        <div className="min-w-0 flex-1">
          <span className="font-bold text-[#0F172A] block truncate">
            {resolvingPin ? 'Updating street details...' : pinSummary}
          </span>
          <span className="text-[#64748B] font-mono">
            {pinnedCoords.lat.toFixed(5)}, {pinnedCoords.lng.toFixed(5)}
          </span>
        </div>

        {pinSource === 'gps' && accuracyText ? (
          <span
            className={`px-2 py-0.5 rounded-full font-bold shrink-0 ${
              accuracyQuality === 'precise'
                ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                : accuracyQuality === 'moderate'
                ? 'bg-blue-50 text-[#2563EB] border border-blue-200'
                : 'bg-amber-50 text-[#B45309] border border-amber-200'
            }`}
          >
            {accuracyQuality === 'precise'
              ? `Exact GPS ${accuracyText}`
              : accuracyQuality === 'moderate'
              ? `Wi-Fi/GPS ${accuracyText} • Drag pin to fine-tune`
              : `Coarse signal ${accuracyText} • Drag map pin!`}
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full font-bold bg-slate-100 text-[#475569] border border-slate-200 shrink-0">
            {pinSource === 'search'
              ? 'Search Pin • Drag to adjust'
              : pinSource === 'saved'
              ? 'Saved Pin'
              : 'Map Pin Exact'}
          </span>
        )}
      </div>
    </div>
  );
}
