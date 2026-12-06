const EARTH_RADIUS_M = 6371000;

export function haversineMeters(lat1, lng1, lat2, lng2) {
  if (![lat1, lng1, lat2, lng2].every((n) => Number.isFinite(Number(n)))) return Infinity;
  const toRad = (deg) => (Number(deg) * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatEtaText(etaSeconds) {
  if (etaSeconds == null || !Number.isFinite(Number(etaSeconds))) return 'Calculating...';
  const totalSec = Math.max(0, Math.round(Number(etaSeconds)));
  if (totalSec < 60) return 'Arriving now (< 1 min)';
  const mins = Math.ceil(totalSec / 60);
  if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'}`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
}

/**
 * Computes road route geometry, distance (km), and duration (seconds) using Mapbox (if token set)
 * or OpenStreetMap OSRM public routing engine, with graceful estimate fallback when offline.
 */
export async function fetchRoadRoute(origin, destination) {
  if (
    !origin ||
    !destination ||
    !Number.isFinite(Number(origin.lat)) ||
    !Number.isFinite(Number(origin.lng)) ||
    !Number.isFinite(Number(destination.lat)) ||
    !Number.isFinite(Number(destination.lng))
  ) {
    return null;
  }

  const lat1 = Number(origin.lat);
  const lng1 = Number(origin.lng);
  const lat2 = Number(destination.lat);
  const lng2 = Number(destination.lng);

  const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN?.trim();

  if (mapboxToken) {
    try {
      const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${lng1},${lat1};${lng2},${lat2}?geometries=geojson&overview=full&access_token=${encodeURIComponent(
        mapboxToken
      )}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const route = data?.routes?.[0];
        if (route?.geometry?.coordinates?.length >= 2) {
          return {
            coordinates: route.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
            distanceKm: Math.round((route.distance / 1000) * 100) / 100,
            durationSeconds: Math.round(route.duration),
            source: 'mapbox',
          };
        }
      }
    } catch {
      // Fall through to OSRM
    }
  }

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    const url = `https://router.project-osrm.org/route/v1/driving/${lng1},${lat1};${lng2},${lat2}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      const route = data?.routes?.[0];
      if (route?.geometry?.coordinates?.length >= 2) {
        return {
          coordinates: route.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
          distanceKm: Math.round((route.distance / 1000) * 100) / 100,
          durationSeconds: Math.round(route.duration),
          source: 'osrm',
        };
      }
    }
  } catch {
    // Graceful offline / timeout fallback below
  }

  const directMeters = haversineMeters(lat1, lng1, lat2, lng2);
  const approxRoadKm = Math.round((directMeters / 1000) * 1.28 * 100) / 100;
  return {
    coordinates: [
      [lat1, lng1],
      [lat2, lng2],
    ],
    distanceKm: approxRoadKm,
    durationSeconds: Math.max(60, Math.round((approxRoadKm / 24) * 3600)),
    source: 'estimate',
  };
}
