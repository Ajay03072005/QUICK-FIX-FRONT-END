import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

function createProviderPinHtml(heading) {
  const arrowRotation = Number.isFinite(Number(heading)) ? Number(heading) : 0;
  const hasHeading = Number.isFinite(Number(heading));
  return `
    <div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;">
      <div style="position:absolute;inset:2px;border-radius:50%;background:rgba(37,99,235,0.22);"></div>
      <div style="background:#2563EB;color:white;width:32px;height:32px;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 16px rgba(20,33,61,0.38);transform:rotate(${arrowRotation}deg);transition:transform 250ms ease;">
        ${
          hasHeading
            ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="white"><path d="M12 2L19 21L12 17L5 21L12 2Z"/></svg>'
            : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>'
        }
      </div>
    </div>
  `;
}

export default function LeafletMapComponent({
  center = [11.0168, 76.9558],
  zoom = 14,
  customerLocation = null,
  providers = [],
  selectedProviderId = null,
  onSelectProvider = null,
  providerLocation = null,
  route = null,
  breadcrumb = null,
  recenterKey = 0,
  height = '440px',
}) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const staticLayersRef = useRef([]);
  const routeLayersRef = useRef([]);
  const liveMarkerRef = useRef(null);
  const animFrameRef = useRef(null);
  const lastFittedKeyRef = useRef(-1);
  const hasFittedInitialRef = useRef(false);

  // Initialize map once
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return undefined;

    const map = L.map(mapRef.current, {
      center,
      zoom,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);

    const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN?.trim();
    const tileUrl = mapboxToken
      ? `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/256/{z}/{x}/{y}@2x?access_token=${mapboxToken}`
      : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    const tileAttribution = mapboxToken
      ? '&copy; Mapbox &copy; OpenStreetMap contributors'
      : '&copy; OpenStreetMap contributors';

    L.tileLayer(tileUrl, {
      attribution: tileAttribution,
      maxZoom: 19,
    }).addTo(map);

    mapInstanceRef.current = map;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize({ animate: false });
          })
        : null;
    if (resizeObserver && mapRef.current) {
      resizeObserver.observe(mapRef.current);
    }
    const initTimer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 150);

    return () => {
      window.clearTimeout(initTimer);
      resizeObserver?.disconnect();
      if (animFrameRef.current) window.cancelAnimationFrame(animFrameRef.current);
      map.remove();
      mapInstanceRef.current = null;
      liveMarkerRef.current = null;
      hasFittedInitialRef.current = false;
    };
  }, []);

  // Render customer marker, provider list markers, and fit bounds on init / explicit recenter
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    staticLayersRef.current.forEach((layer) => map.removeLayer(layer));
    staticLayersRef.current = [];

    const bounds = [];

    if (Number.isFinite(Number(customerLocation?.lat)) && Number.isFinite(Number(customerLocation?.lng))) {
      const cLat = Number(customerLocation.lat);
      const cLng = Number(customerLocation.lng);
      const customerIcon = L.divIcon({
        className: 'custom-customer-pin',
        html: `<div style="position:relative;width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
                 <div style="position:absolute;inset:0;border-radius:50%;background:rgba(20,33,61,0.18);"></div>
                 <div style="background:#14213D;width:22px;height:22px;border-radius:50%;border:3px solid white;box-shadow:0 4px 12px rgba(20,33,61,0.35);"></div>
               </div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });
      const marker = L.marker([cLat, cLng], { icon: customerIcon })
        .addTo(map)
        .bindPopup(
          `<div style="padding:4px 6px;font-weight:700;color:#14213D;font-size:12px;">${
            customerLocation.name || 'Customer Destination'
          }</div>`
        );
      staticLayersRef.current.push(marker);
      bounds.push([cLat, cLng]);
    }

    if (providers?.length > 0) {
      providers.forEach((provider) => {
        const lat = Number(provider.latitude || provider.lat);
        const lng = Number(provider.longitude || provider.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const isSelected = provider.providerUniqueId === selectedProviderId;
        const pinBg = isSelected ? '#2563EB' : '#F59E0B';
        const pinScale = isSelected ? 'transform: scale(1.12);' : '';

        const providerIcon = L.divIcon({
          className: 'custom-provider-pin',
          html: `<div style="background:${pinBg};color:white;padding:4px 10px;border-radius:999px;font-weight:800;font-size:11px;border:2px solid white;box-shadow:0 4px 12px rgba(20,33,61,0.25);white-space:nowrap;${pinScale}">
                   ${provider.distanceKm ? `${Number(provider.distanceKm).toFixed(1)} km` : 'Pro'}
                 </div>`,
          iconSize: [68, 28],
          iconAnchor: [34, 14],
        });

        const marker = L.marker([lat, lng], { icon: providerIcon })
          .addTo(map)
          .on('click', () => {
            if (onSelectProvider) onSelectProvider(provider);
          })
          .bindPopup(`
            <div style="min-width:155px;padding:6px;font-family:Inter,sans-serif;">
              <div style="font-weight:800;font-size:13px;color:#0F172A;margin-bottom:2px;">${
                provider.name || provider.providerName || 'Quick-Fix Pro'
              }</div>
              <div style="font-size:11px;color:#64748B;">★ ${provider.rating || 4.8} • ${
            provider.distanceKm ? `${Number(provider.distanceKm).toFixed(1)} km away` : 'Nearby'
          }</div>
            </div>
          `);

        staticLayersRef.current.push(marker);
        bounds.push([lat, lng]);
      });
    }

    if (Number.isFinite(Number(providerLocation?.lat)) && Number.isFinite(Number(providerLocation?.lng))) {
      bounds.push([Number(providerLocation.lat), Number(providerLocation.lng)]);
    }

    const shouldFit = !hasFittedInitialRef.current || lastFittedKeyRef.current !== recenterKey;
    if (shouldFit) {
      if (bounds.length >= 2) {
        try {
          map.fitBounds(bounds, { padding: [56, 56], maxZoom: 16 });
          hasFittedInitialRef.current = true;
          lastFittedKeyRef.current = recenterKey;
        } catch {
          map.setView(center, zoom);
        }
      } else if (bounds.length === 1) {
        map.setView(bounds[0], zoom);
        hasFittedInitialRef.current = true;
        lastFittedKeyRef.current = recenterKey;
      }
    }
  }, [customerLocation, providers, selectedProviderId, onSelectProvider, recenterKey, center, zoom, providerLocation]);

  // Render road route polyline + travelled breadcrumb trail
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    routeLayersRef.current.forEach((layer) => map.removeLayer(layer));
    routeLayersRef.current = [];

    if (Array.isArray(breadcrumb) && breadcrumb.length >= 2) {
      const trail = L.polyline(breadcrumb, {
        color: '#94A3B8',
        weight: 3,
        opacity: 0.7,
        dashArray: '4, 6',
      }).addTo(map);
      routeLayersRef.current.push(trail);
    }

    if (Array.isArray(route) && route.length >= 2) {
      const casing = L.polyline(route, {
        color: '#14213D',
        weight: 7,
        opacity: 0.2,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(map);
      const roadLine = L.polyline(route, {
        color: '#2563EB',
        weight: 4.5,
        opacity: 0.92,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(map);
      routeLayersRef.current.push(casing, roadLine);
    }
  }, [route, breadcrumb]);

  // Smoothly animate live provider marker across coordinates
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const hasValidProvider =
      Number.isFinite(Number(providerLocation?.lat)) &&
      Number.isFinite(Number(providerLocation?.lng));

    if (!hasValidProvider) {
      if (liveMarkerRef.current) {
        map.removeLayer(liveMarkerRef.current);
        liveMarkerRef.current = null;
      }
      return;
    }

    const targetLat = Number(providerLocation.lat);
    const targetLng = Number(providerLocation.lng);
    const liveIcon = L.divIcon({
      className: 'custom-provider-live-pin',
      html: createProviderPinHtml(providerLocation.heading),
      iconSize: [44, 44],
      iconAnchor: [22, 22],
    });

    if (!liveMarkerRef.current) {
      liveMarkerRef.current = L.marker([targetLat, targetLng], { icon: liveIcon, zIndexOffset: 1000 })
        .addTo(map)
        .bindPopup('<div style="padding:4px 6px;font-weight:700;color:#2563EB;font-size:12px;">Technician Live Location</div>');
      return;
    }

    liveMarkerRef.current.setIcon(liveIcon);
    const startLatLng = liveMarkerRef.current.getLatLng();
    const startLat = startLatLng.lat;
    const startLng = startLatLng.lng;

    if (Math.abs(startLat - targetLat) < 1e-7 && Math.abs(startLng - targetLng) < 1e-7) {
      return;
    }

    if (animFrameRef.current) {
      window.cancelAnimationFrame(animFrameRef.current);
    }

    const duration = 700;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const lat = startLat + (targetLat - startLat) * eased;
      const lng = startLng + (targetLng - startLng) * eased;
      liveMarkerRef.current?.setLatLng([lat, lng]);
      if (t < 1) {
        animFrameRef.current = window.requestAnimationFrame(step);
      }
    };

    animFrameRef.current = window.requestAnimationFrame(step);
  }, [providerLocation?.lat, providerLocation?.lng, providerLocation?.heading]);

  return (
    <div
      className="relative rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm w-full bg-slate-100"
      style={{ height }}
    >
      <div ref={mapRef} className="w-full h-full" />
    </div>
  );
}
