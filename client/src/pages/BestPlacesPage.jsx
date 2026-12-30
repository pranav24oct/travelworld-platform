import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, Clock, Wallet, Utensils, ShieldCheck, ArrowRight, Sparkles, MapPin } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { formatINR } from '../utils/format';
import { LoadingState, ErrorBanner } from '../components/LoadingState';

export default function BestPlacesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [region, setRegion] = useState(searchParams.get('region') || 'India');
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/destinations');
      setDestinations(data.destinations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = destinations.filter((d) => d.region === region);

  const switchRegion = (r) => {
    setRegion(r);
    setSearchParams({ region: r }, { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-14 text-white">
        <div className="section-wrap">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-skybrand-200">
            <MapPin className="h-3.5 w-3.5" />
            Curated Travel Encyclopaedia
          </span>
          <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Best Places to Explore</h1>
          <p className="mt-2 max-w-2xl text-sm text-skybrand-100/90 sm:text-base">
            Complete 10-point destination guides covering attractions, best seasons, duration, estimated budgets,
            activities, nearby sights, stays, local food, culture, tips, and safety.
          </p>

          <div className="mt-7 inline-flex rounded-full bg-white/10 p-1.5 backdrop-blur">
            {['India', 'International'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => switchRegion(tab)}
                className={`rounded-full px-6 py-2.5 text-sm font-bold transition ${
                  region === tab ? 'bg-white text-navy-900 shadow-soft' : 'text-white hover:bg-white/10'
                }`}
              >
                {tab} ({destinations.filter((d) => d.region === tab).length})
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="section-wrap mt-10">
        {loading ? (
          <LoadingState label="Loading destination guides..." />
        ) : error ? (
          <ErrorBanner message={error} onRetry={load} />
        ) : (
          <div className="space-y-8">
            {filtered.map((d, idx) => (
              <article
                key={d._id}
                className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-soft transition hover:shadow-elevated"
              >
                <div className="grid lg:grid-cols-12">
                  <div className="relative min-h-[260px] lg:col-span-4">
                    <img src={d.image} alt={d.name} loading="lazy" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-transparent to-transparent" />
                    <span className="absolute left-4 top-4 rounded-full bg-navy-900/85 px-3 py-1 text-xs font-extrabold text-skybrand-300 backdrop-blur">
                      #{idx + 1} {d.region}
                    </span>
                    <div className="absolute bottom-4 left-4 right-4 text-white">
                      <h2 className="font-display text-3xl font-bold">{d.name}</h2>
                      <p className="text-xs text-skybrand-100">{d.country} &middot; {d.category}</p>
                    </div>
                  </div>

                  <div className="p-6 lg:col-span-8 lg:p-8">
                    <p className="text-sm leading-relaxed text-slate-600">{d.description}</p>

                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="flex items-start gap-2.5 rounded-2xl bg-skybrand-50 p-3 text-xs">
                        <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-skybrand-600" />
                        <div>
                          <div className="font-bold text-slate-500">Best Season</div>
                          <div className="font-bold text-navy-900">{d.bestSeason}</div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5 rounded-2xl bg-skybrand-50 p-3 text-xs">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-skybrand-600" />
                        <div>
                          <div className="font-bold text-slate-500">Recommended Duration</div>
                          <div className="font-bold text-navy-900">{d.recommendedDuration}</div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5 rounded-2xl bg-skybrand-50 p-3 text-xs">
                        <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-skybrand-600" />
                        <div>
                          <div className="font-bold text-slate-500">Est. Starting Budget</div>
                          <div className="font-bold text-navy-900">{formatINR(d.startingPriceINR)}</div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 grid gap-4 text-xs sm:grid-cols-2">
                      <div>
                        <span className="font-extrabold uppercase tracking-wider text-navy-900">Top Attractions: </span>
                        <span className="text-slate-600">{(d.attractions || []).join(' • ')}</span>
                      </div>
                      <div>
                        <span className="font-extrabold uppercase tracking-wider text-navy-900">Popular Activities: </span>
                        <span className="text-slate-600">{(d.activities || []).join(' • ')}</span>
                      </div>
                      <div>
                        <span className="font-extrabold uppercase tracking-wider text-navy-900">Nearby &amp; Gems: </span>
                        <span className="text-slate-600">{[...(d.hiddenGems || []).slice(0, 2), ...(d.nearbyAttractions || []).slice(0, 2)].join(' • ')}</span>
                      </div>
                      <div>
                        <span className="font-extrabold uppercase tracking-wider text-navy-900">Stays: </span>
                        <span className="text-slate-600">
                          {(d.accommodations || []).map((a) => `${a.name} (${a.tier})`).join(', ')}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:grid-cols-2">
                      <p className="flex items-start gap-2">
                        <Utensils className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                        <span><strong className="text-navy-900">Food &amp; Culture:</strong> {d.foodAndCulture}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span><strong className="text-navy-900">Tips &amp; Safety:</strong> {d.safetyInfo}</span>
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2.5">
                      <Link to={`/destinations/${d.slug}`} className="btn-navy py-2 text-xs">
                        Full Guide &amp; Map <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link to={`/planner?destination=${d.slug}`} className="btn-primary py-2 text-xs">
                        <Sparkles className="h-3.5 w-3.5" />
                        Plan {d.name} Trip
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
