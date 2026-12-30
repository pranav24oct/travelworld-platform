import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Clean div-based custom pin icon (avoids bundler asset path issues with default Leaflet markers)
function makePinIcon(color = '#0EA5E9', label = '') {
  return L.divIcon({
    className: 'tw-map-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 6px 16px rgba(11,25,44,.32);color:#fff;font-size:11px;font-weight:800;">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

export const TYPE_COLORS = {
  destination: '#0EA5E9',
  attraction: '#0284C7',
  hotel: '#0B192C',
  restaurant: '#F59E0B',
  activity: '#10B981',
};

export default function TravelMap({
  center = [22.9734, 78.6569],
  zoom = 4,
  markers = [],
  routePoints = [],
  heightClass = 'h-[420px]',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView(center, zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds = [];

    markers.forEach((m) => {
      if (typeof m.lat !== 'number' || typeof m.lng !== 'number') return;
      const color = TYPE_COLORS[m.type] || TYPE_COLORS.destination;
      const symbol = m.type === 'hotel' ? 'H' : m.type === 'restaurant' ? 'R' : m.type === 'activity' ? 'A' : '•';
      const marker = L.marker([m.lat, m.lng], { icon: makePinIcon(color, symbol) }).addTo(group);
      const html = `
        <div style="min-width:170px">
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${color};letter-spacing:.08em">${m.type || 'destination'}</div>
          <div style="font-size:14px;font-weight:800;color:#0B192C;margin-top:2px">${m.title}</div>
          ${m.subtitle ? `<div style="font-size:12px;color:#475569;margin-top:2px">${m.subtitle}</div>` : ''}
          ${m.meta ? `<div style="font-size:11px;font-weight:700;color:#0284C7;margin-top:4px">${m.meta}</div>` : ''}
          ${m.link ? `<a href="${m.link}" style="display:inline-block;margin-top:6px;font-size:12px;font-weight:700;color:#0EA5E9;text-decoration:none">Explore &rarr;</a>` : ''}
        </div>
      `;
      marker.bindPopup(html);
      bounds.push([m.lat, m.lng]);
    });

    if (routePoints.length >= 2) {
      L.polyline(routePoints, {
        color: '#0EA5E9',
        weight: 4,
        dashArray: '8, 8',
        opacity: 0.9,
      }).addTo(group);
      routePoints.forEach((p) => bounds.push(p));
    }

    if (bounds.length === 1) {
      map.setView(bounds[0], Math.max(zoom, 10));
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 12 });
    } else {
      map.setView(center, zoom);
    }
  }, [markers, routePoints, center, zoom]);

  return (
    <div className={`relative w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 shadow-soft ${heightClass}`}>
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
