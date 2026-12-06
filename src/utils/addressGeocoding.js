const normalizeAddressText = (raw) =>
  String(raw || '')
    .trim()
    .replace(/\bTamilnadu\b/gi, 'Tamil Nadu')
    .replace(/\bTuticorin\b/gi, 'Thoothukudi');

const buildQueries = (address) => {
  const normalized = [
    address.addressLine1,
    address.addressLine2,
    address.city,
    address.state,
    address.postalCode,
    address.country || 'India',
  ]
    .filter(Boolean)
    .map(normalizeAddressText)
    .join(', ');
  const postalCode = normalized.match(/\b\d{6}\b/)?.[0];
  const city = normalized.match(/Thoothukudi/i)?.[0] || normalizeAddressText(address.city || '');
  const state = normalizeAddressText(address.state || 'Tamil Nadu');
  return [
    normalized,
    city && state ? `${city}, ${state}, India` : '',
    postalCode && city ? `${postalCode}, ${city}, ${state}, India` : '',
    postalCode ? `${postalCode}, India` : '',
  ].filter((query, index, all) => query && all.indexOf(query) === index);
};

export function classifyGpsAccuracy(accuracyMeters) {
  const val = Number(accuracyMeters);
  if (!Number.isFinite(val)) return 'unknown';
  if (val <= 50) return 'precise';
  if (val <= 250) return 'moderate';
  return 'approximate';
}

export function formatAccuracyBadge(accuracyMeters) {
  const val = Number(accuracyMeters);
  if (!Number.isFinite(val)) return '';
  if (val >= 1000) return `±${(val / 1000).toFixed(1)} km`;
  return `±${Math.round(val)} m`;
}

const normalizePosition = (coords) => ({
  latitude: Number(coords.latitude),
  longitude: Number(coords.longitude),
  accuracy: Number.isFinite(Number(coords.accuracy)) ? Number(coords.accuracy) : null,
  heading: Number.isFinite(Number(coords.heading)) ? Number(coords.heading) : null,
  speed: Number.isFinite(Number(coords.speed)) ? Number(coords.speed) : null,
  quality: classifyGpsAccuracy(coords.accuracy),
  source: 'gps',
});

export async function geocodeAddress(address) {
  for (const query of buildQueries(address)) {
    const params = new URLSearchParams({
      format: 'jsonv2',
      limit: '1',
      countrycodes: 'in',
      addressdetails: '1',
      'accept-language': 'en',
      q: query,
    });
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: { Accept: 'application/json', 'Accept-Language': 'en' },
    });
    if (!response.ok) throw new Error(`Address lookup failed with status ${response.status}`);
    const result = (await response.json())[0];
    if (result && Number.isFinite(Number(result.lat)) && Number.isFinite(Number(result.lon))) {
      return {
        latitude: Number(result.lat),
        longitude: Number(result.lon),
        displayName: result.display_name,
      };
    }
  }
  throw new Error('Address not found');
}

export async function searchPlaceSuggestions(
  query,
  { nearLat = null, nearLng = null, limit = 5, signal } = {}
) {
  const trimmed = normalizeAddressText(query);
  if (!trimmed || trimmed.length < 3) return [];

  const params = new URLSearchParams({
    format: 'jsonv2',
    limit: String(limit),
    countrycodes: 'in',
    addressdetails: '1',
    'accept-language': 'en',
    q: trimmed,
  });

  if (Number.isFinite(Number(nearLat)) && Number.isFinite(Number(nearLng))) {
    const lat = Number(nearLat);
    const lng = Number(nearLng);
    const delta = 0.25;
    params.set('viewbox', `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`);
    params.set('bounded', '0');
  }

  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json', 'Accept-Language': 'en' },
  });
  if (!response.ok) return [];
  const results = await response.json();
  if (!Array.isArray(results)) return [];

  return results
    .filter((item) => Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lon)))
    .map((item) => {
      const parsed = formatReverseAddressParts(item, Number(item.lat), Number(item.lon));
      const parts = String(item.display_name || '').split(',').map((s) => s.trim());
      return {
        id: String(item.place_id || `${item.lat}-${item.lon}`),
        title: parsed.shortLabel || parts[0] || item.display_name,
        subtitle: parts.slice(1, 4).join(', ') || item.display_name,
        displayName: item.display_name || '',
        latitude: Number(item.lat),
        longitude: Number(item.lon),
        parsed,
      };
    });
}

/**
 * Swiggy/Rapido-style multi-sample GPS stabilization:
 * Collects incoming readings via watchPosition(maximumAge: 0) over a brisk window,
 * emits progressive fixes via onCandidate, keeps the tightest accuracy reading,
 * and settles early once a sharp GPS/Wi-Fi lock is achieved.
 */
export function getCurrentCoordinates({
  targetAccuracy = 35,
  goodAccuracy = 85,
  maxWaitMs = 6500,
  onCandidate,
} = {}) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location is not supported by this browser'));
      return;
    }

    let best = null;
    let sampleCount = 0;
    let settled = false;
    const startedAt = Date.now();
    let timerId = null;

    const cleanup = (watchId) => {
      if (timerId != null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      if (watchId != null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };

    const finish = (watchId, coords) => {
      if (settled) return;
      settled = true;
      cleanup(watchId);
      resolve(coords);
    };

    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (settled) return;
        sampleCount += 1;
        const candidate = normalizePosition(coords);

        const isSharper =
          !best ||
          (candidate.accuracy != null &&
            (best.accuracy == null || candidate.accuracy < best.accuracy));
        if (isSharper) {
          best = candidate;
          if (typeof onCandidate === 'function') {
            onCandidate(best);
          }
        }

        const acc = candidate.accuracy ?? 9999;
        const elapsed = Date.now() - startedAt;

        if (acc <= targetAccuracy) {
          finish(watchId, best);
          return;
        }
        if (acc <= goodAccuracy && (sampleCount >= 2 || elapsed >= 2200)) {
          finish(watchId, best);
        }
      },
      (error) => {
        if (settled) return;
        // If we already got a partial candidate before an intermittent error, return it
        if (best) {
          finish(watchId, best);
          return;
        }
        settled = true;
        cleanup(watchId);
        reject(error);
      },
      { enableHighAccuracy: true, timeout: maxWaitMs + 2000, maximumAge: 0 }
    );

    timerId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      navigator.geolocation.clearWatch(watchId);
      if (best) {
        resolve(best);
      } else {
        reject(new Error('No location reading was received in time'));
      }
    }, maxWaitMs);
  });
}

function formatReverseAddressParts(result, latitude, longitude) {
  const address = result?.address || {};
  const primaryParts = [
    address.house_number,
    address.building || address.amenity || address.shop || address.office,
    address.road || address.pedestrian || address.footway || address.path,
  ].filter(Boolean);

  const area =
    address.suburb ||
    address.neighbourhood ||
    address.quarter ||
    address.residential ||
    address.city_district ||
    '';

  const city =
    address.city || address.town || address.village || address.municipality || address.county || '';

  const addressLine1 =
    primaryParts.join(', ') || area || String(result?.display_name || '').split(',')[0] || '';
  const shortLabel =
    [address.road || area || addressLine1, city].filter(Boolean).slice(0, 2).join(', ') ||
    result?.display_name ||
    'Pinned Spot';

  return {
    addressLine1,
    addressLine2: area && area !== addressLine1 ? area : address.state_district || '',
    city,
    state: address.state || '',
    postalCode: address.postcode || '',
    country: address.country || 'India',
    latitude,
    longitude,
    shortLabel,
    displayName: result?.display_name || '',
  };
}

export async function reverseGeocodeCoordinates(latitude, longitude, { signal } = {}) {
  const params = new URLSearchParams({
    format: 'jsonv2',
    addressdetails: '1',
    zoom: '18',
    'accept-language': 'en',
    lat: String(latitude),
    lon: String(longitude),
  });
  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json', 'Accept-Language': 'en' },
  });
  if (!response.ok) throw new Error(`Location lookup failed with status ${response.status}`);
  const result = await response.json();
  return formatReverseAddressParts(result, Number(latitude), Number(longitude));
}
