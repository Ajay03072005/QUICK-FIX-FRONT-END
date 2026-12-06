import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function LeafletMapComponent({
  center = [11.0168, 76.9558],
  zoom = 13,
  customerLocation = null,
  providers = [],
  selectedProviderId = null,
  onSelectProvider = null,
  providerLocation = null,
  route = null,
  height = '420px',
}) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layersRef = useRef([]);

  useEffect(() => {
    if (!mapRef.current) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapRef.current, {
        center,
        zoom,
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        maxZoom: 19,
      }).addTo(mapInstanceRef.current);
    }

    const map = mapInstanceRef.current;

    layersRef.current.forEach((layer) => map.removeLayer(layer));
    layersRef.current = [];

    const bounds = [];

    // Customer Pin (Deep Navy with subtle pulse)
    if (customerLocation?.lat && customerLocation?.lng) {
      const customerIcon = L.divIcon({
        className: 'custom-customer-pin',
        html: `<div style="position:relative;width:30px;height:30px;display:flex;align-items:center;justify-content:center;">
                 <div style="position:absolute;inset:-4px;border-radius:50%;background:rgba(20,33,61,0.18);"></div>
                 <div style="background:#14213D;width:22px;height:22px;border-radius:50%;border:3px solid white;box-shadow:0 4px 12px rgba(20,33,61,0.35);"></div>
               </div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });
      const marker = L.marker([customerLocation.lat, customerLocation.lng], { icon: customerIcon })
        .addTo(map)
        .bindPopup('<div style="padding:4px 6px;font-weight:700;color:#14213D;font-size:12px;">Your Service Location</div>');
      layersRef.current.push(marker);
      bounds.push([customerLocation.lat, customerLocation.lng]);
    }

    // Live Provider Marker (Royal Blue beacon)
    if (providerLocation?.lat && providerLocation?.lng) {
      const liveIcon = L.divIcon({
        className: 'custom-provider-live-pin',
        html: `<div style="position:relative;width:38px;height:38px;display:flex;align-items:center;justify-content:center;">
                 <div style="position:absolute;inset:0;border-radius:50%;background:rgba(37,99,235,0.22);"></div>
                 <div style="background:#2563EB;color:white;width:30px;height:30px;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;box-shadow:0 6px 14px rgba(37,99,235,0.4);">★</div>
               </div>`,
        iconSize: [38, 38],
        iconAnchor: [19, 19],
      });
      const marker = L.marker([providerLocation.lat, providerLocation.lng], { icon: liveIcon })
        .addTo(map)
        .bindPopup('<div style="padding:4px 6px;font-weight:700;color:#2563EB;font-size:12px;">Technician En Route</div>');
      layersRef.current.push(marker);
      bounds.push([providerLocation.lat, providerLocation.lng]);
    }

    // Nearby Provider Pins
    if (providers?.length > 0) {
      providers.forEach((provider) => {
        const lat = Number(provider.latitude || provider.lat);
        const lng = Number(provider.longitude || provider.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const isSelected = provider.providerUniqueId === selectedProviderId;
        const pinBg = isSelected ? '#2563EB' : '#F59E0B';
        const pinScale = isSelected ? 'transform: scale(1.14);' : '';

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
              <div style="font-weight:800;font-size:13px;color:#0F172A;margin-bottom:2px;">${provider.name || provider.providerName || 'Quick-Fix Pro'}</div>
              <div style="font-size:11px;color:#64748B;margin-bottom:4px;">★ ${provider.rating || 4.8} • ${provider.distanceKm ? `${Number(provider.distanceKm).toFixed(1)} km away` : 'Nearby'}</div>
              ${provider.estimatedTotalPrice ? `<div style="font-size:12px;font-weight:800;color:#2563EB;">₹${provider.estimatedTotalPrice}</div>` : ''}
            </div>
          `);

        layersRef.current.push(marker);
        bounds.push([lat, lng]);
      });
    }

    // Route Line
    if (route && route.length >= 2) {
      const polyline = L.polyline(route, {
        color: '#2563EB',
        weight: 4,
        opacity: 0.85,
        dashArray: '8, 8',
      }).addTo(map);
      layersRef.current.push(polyline);
    }

    if (bounds.length > 0) {
      try {
        map.fitBounds(bounds, { padding: [46, 46], maxZoom: 15 });
      } catch {
        map.setView(center, zoom);
      }
    } else {
      map.setView(center, zoom);
    }
  }, [center, zoom, customerLocation, providers, selectedProviderId, providerLocation, route, onSelectProvider]);

  return (
    <div
      className="relative rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm w-full bg-slate-100"
      style={{ height }}
    >
      <div ref={mapRef} className="w-full h-full" />
    </div>
  );
}
