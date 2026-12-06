const LAST_PIN_STORAGE_KEY = 'quickfix_last_confirmed_pin';

const normalizeAddressText = (raw) =>
  String(raw || '')
    .trim()
    .replace(/\bTamilnadu\b/gi, 'Tamil Nadu')
    .replace(/\bTuticorin\b/gi, 'Thoothukudi');

export function getLastConfirmedLocation() {
  try {
    const raw = localStorage.getItem(LAST_PIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const lat = Number(parsed?.latitude);
    const lng = Number(parsed?.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
      return { ...parsed, latitude: lat, longitude: lng };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveLastConfirmedLocation(details) {
  try {
    const lat = Number(details?.latitude);
    const lng = Number(details?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return;
    localStorage.setItem(
      LAST_PIN_STORAGE_KEY,
      JSON.stringify({
        latitude: lat,
        longitude: lng,
        shortLabel: details.shortLabel || '',
        city: details.city || '',
        state: details.state || '',
        updatedAt: Date.now(),
      })
    );
  } catch {
    // ignore storage errors
  }
}

export function distanceKmBetween(lat1, lon1, lat2, lon2) {
  return haversineMeters(lat1, lon1, lat2, lon2) / 1000;
}

const isAsciiLatin = (val) => Boolean(val && /^[\u0020-\u007E]+$/.test(String(val).trim()));

const pickPreferEnglish = (...candidates) => {
  const cleaned = candidates
    .map((c) => (typeof c === 'string' ? c.trim() : ''))
    .filter(Boolean);
  return cleaned.find(isAsciiLatin) || cleaned[0] || '';
};

const haversineMeters = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const buildQueries = (address) => {
  const normalized = [
    address.doorNo,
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
  { nearLat = null, nearLng = null, limit = 6, signal } = {}
) {
  const trimmed = normalizeAddressText(query);
  if (!trimmed || trimmed.length < 2) return [];

  const params = new URLSearchParams({
    format: 'jsonv2',
    limit: String(limit),
    countrycodes: 'in',
    addressdetails: '1',
    namedetails: '1',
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

  const photonUrl = new URL('https://photon.komoot.io/api/');
  photonUrl.searchParams.set('q', trimmed);
  photonUrl.searchParams.set('lang', 'en');
  photonUrl.searchParams.set('limit', String(limit));
  // Bias India roughly if no fine-tuned local center
  if (Number.isFinite(Number(nearLat)) && Number.isFinite(Number(nearLng))) {
    photonUrl.searchParams.set('lat', String(nearLat));
    photonUrl.searchParams.set('lon', String(nearLng));
  }

  const [nomSettled, photonSettled] = await Promise.allSettled([
    fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      signal,
      headers: { Accept: 'application/json', 'Accept-Language': 'en' },
    }).then((r) => (r.ok ? r.json() : [])),
    fetch(photonUrl.toString(), {
      signal,
      headers: { Accept: 'application/json' },
    }).then((r) => (r.ok ? r.json() : { features: [] })),
  ]);

  if (signal?.aborted) return [];

  const mappedNom =
    nomSettled.status === 'fulfilled' && Array.isArray(nomSettled.value)
      ? nomSettled.value
          .filter((item) => Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lon)))
          .map((item) => {
            const parsed = formatNominatimParts(item, Number(item.lat), Number(item.lon));
            const parts = String(item.display_name || '')
              .split(',')
              .map((s) => s.trim());
            return {
              id: `nom-${item.place_id || `${item.lat}-${item.lon}`}`,
              title: parsed.shortLabel || parts[0] || item.display_name,
              subtitle: parts.slice(1, 4).join(', ') || item.display_name,
              displayName: item.display_name || '',
              latitude: Number(item.lat),
              longitude: Number(item.lon),
              parsed,
            };
          })
      : [];

  const mappedPhoton =
    photonSettled.status === 'fulfilled' && Array.isArray(photonSettled.value?.features)
      ? photonSettled.value.features
          .filter((f) => {
            const props = f?.properties || {};
            return (
              Array.isArray(f?.geometry?.coordinates) &&
              f.geometry.coordinates.length >= 2 &&
              (!props.countrycode || String(props.countrycode).toUpperCase() === 'IN')
            );
          })
          .map((f, idx) => {
            const props = f.properties || {};
            const [lng, lat] = f.geometry.coordinates.map(Number);
            const doorNo = String(props.housenumber || '').trim();
            const street = pickPreferEnglish(props.street);
            const area = pickPreferEnglish(props.district, props.locality, props.suburb);
            const city = pickPreferEnglish(props.city, props.county, props.name);
            const state = pickPreferEnglish(props.state);
            const postalCode = String(props.postcode || '').trim();
            const title =
              [pickPreferEnglish(props.name), street, city].filter(Boolean).slice(0, 2).join(', ') ||
              city ||
              'Pinned Location';
            const subtitle = [area, city, state, postalCode].filter(Boolean).join(', ');
            return {
              id: `ph-${props.osm_id || idx}-${lat.toFixed(4)}-${lng.toFixed(4)}`,
              title,
              subtitle,
              displayName: [title, subtitle].filter(Boolean).join(', '),
              latitude: lat,
              longitude: lng,
              parsed: {
                doorNo,
                street,
                area,
                landmark: props.osm_key !== 'highway' ? pickPreferEnglish(props.name) : '',
                addressLine1: [doorNo, street || pickPreferEnglish(props.name) || area]
                  .filter(Boolean)
                  .join(', '),
                addressLine2: area || '',
                city,
                state,
                postalCode,
                country: pickPreferEnglish(props.country) || 'India',
                latitude: lat,
                longitude: lng,
                shortLabel: title,
                displayName: [title, subtitle].filter(Boolean).join(', '),
              },
            };
          })
      : [];

  const combined = [...mappedNom, ...mappedPhoton];
  const deduped = [];
  for (const item of combined) {
    const duplicate = deduped.some(
      (existing) => haversineMeters(existing.latitude, existing.longitude, item.latitude, item.longitude) < 80
    );
    if (!duplicate) deduped.push(item);
    if (deduped.length >= limit) break;
  }
  return deduped;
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

function formatNominatimParts(result, latitude, longitude) {
  const address = result?.address || {};
  const named = result?.namedetails || {};

  const doorNo = String(address.house_number || '').trim();
  const building = pickPreferEnglish(
    address.building,
    address.house_name,
    address.amenity,
    address.shop,
    address.office,
    named['name:en'],
    named.int_name
  );
  const street = pickPreferEnglish(
    address.road,
    address.pedestrian,
    address.footway,
    address.residential,
    address.path
  );
  const area = pickPreferEnglish(
    address.neighbourhood,
    address.suburb,
    address.quarter,
    address.hamlet,
    address.city_district
  );
  const city = pickPreferEnglish(
    address.city,
    address.town,
    address.village,
    address.municipality,
    address.state_district,
    address.county
  );

  const primaryLine =
    [doorNo, building && building !== area ? building : '', street].filter(Boolean).join(', ') ||
    area ||
    String(result?.display_name || '')
      .split(',')[0]
      ?.trim() ||
    '';

  const shortLabel =
    [doorNo ? `No. ${doorNo}` : '', street || building || area, city]
      .filter(Boolean)
      .slice(0, 3)
      .join(', ') ||
    result?.display_name ||
    'Pinned Spot';

  return {
    doorNo,
    street,
    building: building && building !== area ? building : '',
    area,
    landmark: '',
    addressLine1: primaryLine,
    addressLine2: area && area !== primaryLine ? area : '',
    city,
    state: pickPreferEnglish(address.state),
    postalCode: String(address.postcode || '').trim(),
    country: pickPreferEnglish(address.country) || 'India',
    latitude,
    longitude,
    shortLabel,
    displayName: result?.display_name || '',
  };
}

async function fetchPhotonNearbyDetails(latitude, longitude, signal) {
  const url = `https://photon.komoot.io/reverse?lon=${encodeURIComponent(
    longitude
  )}&lat=${encodeURIComponent(latitude)}&lang=en&limit=6`;
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) return null;
  const json = await res.json();
  const features = Array.isArray(json?.features) ? json.features : [];
  if (features.length === 0) return null;

  let doorNo = '';
  let street = '';
  let area = '';
  let landmark = '';
  let city = '';
  let state = '';
  let postalCode = '';

  for (const feat of features) {
    const props = feat?.properties || {};
    const coords = feat?.geometry?.coordinates;
    const dist =
      Array.isArray(coords) && coords.length >= 2
        ? haversineMeters(latitude, longitude, Number(coords[1]), Number(coords[0]))
        : 999;

    if (!doorNo && props.housenumber && dist <= 65) {
      doorNo = String(props.housenumber).trim();
    }
    if (!street && props.street && dist <= 180) {
      street = pickPreferEnglish(props.street);
    }
    if (
      !street &&
      props.osm_key === 'highway' &&
      props.name &&
      dist <= 160
    ) {
      street = pickPreferEnglish(props.name);
    }
    if (
      !landmark &&
      props.name &&
      props.osm_key !== 'highway' &&
      props.osm_key !== 'boundary' &&
      props.osm_key !== 'place' &&
      dist <= 160
    ) {
      landmark = pickPreferEnglish(props.name);
    }
    if (!area && (props.district || props.locality || props.suburb)) {
      area = pickPreferEnglish(props.district, props.locality, props.suburb);
    }
    if (!city && (props.city || props.county)) {
      city = pickPreferEnglish(props.city, props.county);
    }
    if (!state && props.state) {
      state = pickPreferEnglish(props.state);
    }
    if (!postalCode && props.postcode) {
      postalCode = String(props.postcode).trim();
    }
  }

  return { doorNo, street, area, landmark, city, state, postalCode };
}

async function fetchOverpassNearestStreetAndHouse(latitude, longitude, signal) {
  const query = `[out:json][timeout:4];(way(around:140,${latitude},${longitude})["highway"]["name"];node(around:60,${latitude},${longitude})["addr:housenumber"];way(around:60,${latitude},${longitude})["addr:housenumber"];node(around:120,${latitude},${longitude})["name"]["amenity"];node(around:120,${latitude},${longitude})["name"]["shop"];);out center 8;`;
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!res.ok) return null;
  const json = await res.json();
  const elements = Array.isArray(json?.elements) ? json.elements : [];
  if (elements.length === 0) return null;

  const withDistance = elements
    .map((el) => {
      const eLat = el.lat ?? el.center?.lat;
      const eLng = el.lon ?? el.center?.lon;
      const dist =
        eLat != null && eLng != null ? haversineMeters(latitude, longitude, eLat, eLng) : 9999;
      return { el, dist };
    })
    .sort((a, b) => a.dist - b.dist);

  let doorNo = '';
  let street = '';
  let landmark = '';

  for (const { el, dist } of withDistance) {
    const tags = el.tags || {};
    if (!doorNo && tags['addr:housenumber'] && dist <= 55) {
      doorNo = String(tags['addr:housenumber']).trim();
      if (!street && tags['addr:street']) {
        street = pickPreferEnglish(tags['addr:street']);
      }
    }
    if (!street && tags.highway) {
      street = pickPreferEnglish(tags['name:en'], tags.int_name, tags.name);
    }
    if (!landmark && (tags.amenity || tags.shop)) {
      landmark = pickPreferEnglish(tags['name:en'], tags.int_name, tags.name);
    }
  }

  return { doorNo, street, landmark };
}

async function tryMapboxReverse(latitude, longitude, signal) {
  const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN?.trim();
  if (!mapboxToken) return null;

  const url = `https://api.mapbox.com/search/geocode/v6/reverse?longitude=${encodeURIComponent(
    longitude
  )}&latitude=${encodeURIComponent(latitude)}&language=en&limit=1&access_token=${encodeURIComponent(
    mapboxToken
  )}`;
  const res = await fetch(url, { signal });
  if (!res.ok) return null;
  const json = await res.json();
  const feat = json?.features?.[0];
  if (!feat) return null;
  const props = feat.properties || {};
  const ctx = props.context || {};

  const doorNo = ctx.address?.address_number || '';
  const street = ctx.street?.name || ctx.address?.street_name || '';
  const area = ctx.neighborhood?.name || ctx.locality?.name || '';
  const city = ctx.place?.name || ctx.district?.name || '';
  const state = ctx.region?.name || '';
  const postalCode = ctx.postcode?.name || '';
  const country = ctx.country?.name || 'India';
  const addressLine1 =
    [doorNo, street].filter(Boolean).join(', ') || props.name || area || props.full_address || '';

  return {
    doorNo,
    street,
    building: '',
    area,
    landmark: '',
    addressLine1,
    addressLine2: area && area !== addressLine1 ? area : '',
    city,
    state,
    postalCode,
    country,
    latitude: Number(latitude),
    longitude: Number(longitude),
    shortLabel: [doorNo ? `No. ${doorNo}` : '', street || area, city].filter(Boolean).join(', '),
    displayName: props.full_address || addressLine1,
  };
}

export async function reverseGeocodeCoordinates(latitude, longitude, { signal } = {}) {
  const lat = Number(latitude);
  const lng = Number(longitude);

  // 1. High-precision Mapbox reverse geocoding if configured
  try {
    const mapboxResult = await tryMapboxReverse(lat, lng, signal);
    if (mapboxResult && (mapboxResult.street || mapboxResult.doorNo)) {
      return mapboxResult;
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
  }

  // 2. Parallel Nominatim (hierarchy + English tags) + Photon (nearest streets, doors & POIs)
  const nominatimParams = new URLSearchParams({
    format: 'jsonv2',
    addressdetails: '1',
    namedetails: '1',
    zoom: '18',
    'accept-language': 'en',
    lat: String(lat),
    lon: String(lng),
  });

  const [nomRes, photonRes] = await Promise.allSettled([
    fetch(`https://nominatim.openstreetmap.org/reverse?${nominatimParams.toString()}`, {
      signal,
      headers: { Accept: 'application/json', 'Accept-Language': 'en' },
    }).then(async (r) => {
      if (!r.ok) throw new Error(`Nominatim ${r.status}`);
      return formatNominatimParts(await r.json(), lat, lng);
    }),
    fetchPhotonNearbyDetails(lat, lng, signal),
  ]);

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const base =
    nomRes.status === 'fulfilled'
      ? nomRes.value
      : {
          doorNo: '',
          street: '',
          building: '',
          area: '',
          landmark: '',
          addressLine1: '',
          addressLine2: '',
          city: '',
          state: '',
          postalCode: '',
          country: 'India',
          latitude: lat,
          longitude: lng,
          shortLabel: '',
          displayName: '',
        };

  const photon = photonRes.status === 'fulfilled' ? photonRes.value : null;

  let doorNo = base.doorNo || photon?.doorNo || '';
  let street = base.street || photon?.street || '';
  let landmark = base.landmark || photon?.landmark || '';
  const area = base.area || photon?.area || '';
  const city = base.city || photon?.city || '';
  const state = base.state || photon?.state || '';
  const postalCode = base.postalCode || photon?.postalCode || '';

  // 3. If still no street/door (e.g. inside an un-addressed colony plot), query nearest road/POI via Overpass
  if (!street || (!doorNo && !landmark)) {
    try {
      const overpass = await fetchOverpassNearestStreetAndHouse(lat, lng, signal);
      if (overpass) {
        if (!doorNo && overpass.doorNo) doorNo = overpass.doorNo;
        if (!street && overpass.street) street = overpass.street;
        if (!landmark && overpass.landmark) landmark = overpass.landmark;
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
    }
  }

  const streetOrArea = street || (area ? area : '');
  const addressLine1 =
    [doorNo, base.building && base.building !== streetOrArea ? base.building : '', streetOrArea]
      .filter(Boolean)
      .join(', ') || base.addressLine1;

  const line2Parts = [
    area && !addressLine1.toLowerCase().includes(area.toLowerCase()) ? area : '',
    landmark && !addressLine1.toLowerCase().includes(landmark.toLowerCase())
      ? `Near ${landmark}`
      : '',
  ].filter(Boolean);

  const addressLine2 = line2Parts.join(' • ') || base.addressLine2;
  const shortLabel =
    [doorNo ? `No. ${doorNo}` : '', street || landmark || area, city]
      .filter(Boolean)
      .slice(0, 3)
      .join(', ') ||
    base.displayName ||
    'Pinned Spot';

  return {
    ...base,
    doorNo,
    street,
    area,
    landmark,
    addressLine1,
    addressLine2,
    city,
    state,
    postalCode,
    shortLabel,
  };
}

export function composeAddressLine1(doorNo, streetLine) {
  const door = String(doorNo || '').trim();
  const street = String(streetLine || '').trim();
  if (!door) return street;
  if (!street) return door;
  if (street.toLowerCase().startsWith(door.toLowerCase())) return street;
  return `${door}, ${street}`;
}

export function applyPickedLocationToForm(current, picked) {
  const streetPart =
    [picked.street || '', !picked.street ? picked.area || '' : ''].filter(Boolean).join(', ') ||
    picked.addressLine1 ||
    current.addressLine1;

  return {
    ...current,
    doorNo: current.doorNo ? current.doorNo : picked.doorNo || '',
    addressLine1: streetPart,
    addressLine2: picked.addressLine2 ?? current.addressLine2,
    city: picked.city || current.city,
    state: picked.state || current.state,
    postalCode: picked.postalCode || current.postalCode,
    country: picked.country || current.country || 'India',
    latitude: picked.latitude,
    longitude: picked.longitude,
  };
}
