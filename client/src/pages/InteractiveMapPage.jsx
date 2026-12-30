import React, { useEffect, useState, useMemo } from 'react';
import { Route, MapPin, Navigation } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { formatINR, haversineKm } from '../utils/format';
import TravelMap, { TYPE_COLORS } from '../components/TravelMap';
import { LoadingState } from '../components/LoadingState';

export default function InteractiveMapPage() {
  const [destinations, setDestinations] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [layers, setLayers] = useState({ destination: true, attraction: true, hotel: true, restaurant: true, activity: true, airport: true, railway: true });
  const [fromSlug, setFromSlug] = useState('jaipur');
  const [toSlug, setToSlug] = useState('goa');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([apiFetch('/search/map-data'), apiFetch('/live/maps/config')])
      .then(([res, mapCfg]) => {
        setDestinations(res.destinations || []);
        setHubs(mapCfg.hubs || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const markers = useMemo(() => {
    const list = [];
    destinations.forEach((d) => {
      if (layers.destination) {
        list.push({
          lat: d.coordinates.lat,
          lng: d.coordinates.lng,
          type: 'destination',
          title: `${d.name}, ${d.country}`,
          subtitle: `${d.category} • Best: ${d.bestSeason}`,
          meta: `Est. from ${formatINR(d.startingPriceINR)}`,
          link: `/destinations/${d.slug}`,
        });
      }
      (d.pointsOfInterest || []).forEach((p) => {
        if (layers[p.type]) {
          list.push({
            lat: p.lat,
            lng: p.lng,
            type: p.type,
            title: `${p.name} (${d.name})`,
            subtitle: p.description,
            meta: p.priceRange,
          });
        }
      });
    });
    hubs.forEach((h) => {
      if (layers[h.type]) {
        list.push({
          lat: h.lat,
          lng: h.lng,
          type: h.type === 'railway' ? 'hotel' : 'attraction',
          title: `${h.name} (${h.code})`,
          subtitle: `${h.city} • ${h.type === 'airport' ? 'Airport' : 'Railway Station'}`,
          meta: 'Reference Transit Hub',
        });
      }
    });
    return list;
  }, [destinations, hubs, layers]);

  const fromDest = destinations.find((d) => d.slug === fromSlug);
  const toDest = destinations.find((d) => d.slug === toSlug);
  const routePoints = fromDest && toDest ? [[fromDest.coordinates.lat, fromDest.coordinates.lng], [toDest.coordinates.lat, toDest.coordinates.lng]] : [];
  const distanceKm = fromDest && toDest ? haversineKm(fromDest.coordinates, toDest.coordinates) : 0;
  const estFlightHours = distanceKm > 0 ? Math.max(1, (distanceKm / 780).toFixed(1)) : 0;

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-12 text-white">
        <div className="section-wrap">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-skybrand-200">
            <MapPin className="h-3.5 w-3.5" /> Interactive OpenStreetMap Explorer
          </span>
          <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Interactive Trip Map</h1>
          <p className="mt-2 max-w-2xl text-sm text-skybrand-100/90">
            Explore destinations, attractions, recommended hotels, restaurants, activities, and measure direct travel
            distances between cities.
          </p>
        </div>
      </div>

      <div className="section-wrap mt-8 space-y-5">
        <div className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-soft lg:grid-cols-12 lg:items-center">
          <div className="flex flex-wrap gap-2 lg:col-span-6">
            {Object.keys(layers).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setLayers((prev) => ({ ...prev, [k]: !prev[k] }))}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                  layers[k] ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: TYPE_COLORS[k] }} />
                {k}s
              </button>
            ))}
          </div>

          <div className="grid gap-2 sm:grid-cols-3 lg:col-span-6">
            <select value={fromSlug} onChange={(e) => setFromSlug(e.target.value)} className="input-field py-2 text-xs">
              {destinations.map((d) => <option key={d.slug} value={d.slug}>From: {d.name}</option>)}
            </select>
            <select value={toSlug} onChange={(e) => setToSlug(e.target.value)} className="input-field py-2 text-xs">
              {destinations.map((d) => <option key={d.slug} value={d.slug}>To: {d.name}</option>)}
            </select>
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-skybrand-50 px-3 py-2 text-xs font-bold text-skybrand-900">
              <Route className="h-4 w-4 text-skybrand-600" />
              {distanceKm.toLocaleString()} km (~{estFlightHours}h air)
            </div>
          </div>
        </div>

        {loading ? (
          <LoadingState label="Loading interactive map pins..." />
        ) : (
          <TravelMap markers={markers} routePoints={routePoints} center={[22.97, 78.65]} zoom={4} heightClass="h-[540px]" />
        )}

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <Navigation className="h-4 w-4 text-skybrand-500" />
          <span>Showing {markers.length} interactive pins. Click any pin for details, price cues, and destination guide links.</span>
        </div>
      </div>
    </div>
  );
}
