import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, MapPin } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { LoadingState } from '../components/LoadingState';

export default function GalleryPage() {
  const [region, setRegion] = useState('All');
  const [destinations, setDestinations] = useState([]);
  const [lightbox, setLightbox] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/destinations')
      .then((res) => setDestinations(res.destinations || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = region === 'All' ? destinations : destinations.filter((d) => d.region === region);

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-14 text-white">
        <div className="section-wrap">
          <h1 className="font-display text-4xl font-bold sm:text-5xl">Travel Gallery</h1>
          <p className="mt-2 max-w-xl text-sm text-skybrand-100/90">
            Visual inspiration across India’s mountains and coastlines alongside iconic global cities and islands.
          </p>
          <div className="mt-6 inline-flex rounded-full bg-white/10 p-1.5 backdrop-blur">
            {['All', 'India', 'International'].map((tab) => (
              <button
                key={tab}
                onClick={() => setRegion(tab)}
                className={`rounded-full px-5 py-2 text-xs font-bold ${
                  region === tab ? 'bg-white text-navy-900' : 'text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="section-wrap mt-10">
        {loading ? (
          <LoadingState />
        ) : (
          <div className="columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
            {filtered.map((d) => (
              <button
                key={d._id}
                onClick={() => setLightbox(d)}
                className="group relative block w-full overflow-hidden rounded-3xl bg-slate-200 text-left shadow-soft break-inside-avoid"
              >
                <img
                  src={d.image}
                  alt={d.name}
                  loading="lazy"
                  className="w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent opacity-90" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <div className="font-display text-xl font-bold">{d.name}</div>
                  <div className="flex items-center gap-1 text-xs text-skybrand-200">
                    <MapPin className="h-3.5 w-3.5" /> {d.country} &middot; {d.category}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/90 p-4 backdrop-blur"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-w-4xl overflow-hidden rounded-3xl bg-white shadow-elevated" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setLightbox(null)} className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-navy-900">
              <X className="h-5 w-5" />
            </button>
            <img src={lightbox.image} alt={lightbox.name} className="max-h-[65vh] w-full object-cover" />
            <div className="flex flex-wrap items-center justify-between gap-4 p-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-navy-900">{lightbox.name}, {lightbox.country}</h2>
                <p className="text-sm text-slate-600">{lightbox.tagline}</p>
              </div>
              <Link to={`/destinations/${lightbox.slug}`} className="btn-primary">
                View Guide
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
