import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Sun, CloudRain, Snowflake, Sparkles, PartyPopper, ArrowRight } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { formatINR } from '../utils/format';
import { LoadingState, ErrorBanner } from '../components/LoadingState';

const SEASON_ICONS = {
  Summer: Sun,
  Monsoon: CloudRain,
  Winter: Snowflake,
  Holidays: PartyPopper,
  Spring: Sparkles,
};

export default function BestTimePage() {
  const [data, setData] = useState(null);
  const [activeSeason, setActiveSeason] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/planner/seasonal');
      setData(res);
      const curr = res.seasons?.find((s) => s.isCurrentSeason) || res.seasons?.[0];
      if (curr) setActiveSeason(curr.season);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <div className="pt-28"><LoadingState label="Loading seasonal recommendations..." /></div>;
  if (error || !data) return <div className="section-wrap pt-28 pb-20"><ErrorBanner message={error} onRetry={load} /></div>;

  const selected = data.seasons.find((s) => s.season === activeSeason) || data.seasons[0];

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-700 py-14 text-white">
        <div className="section-wrap">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-skybrand-200">
            <CalendarDays className="h-3.5 w-3.5" />
            Current Month: {data.currentMonthName}
          </span>
          <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Best Time to Travel</h1>
          <p className="mt-2 max-w-2xl text-sm text-skybrand-100/90 sm:text-base">
            Seasonal destination picks shaped by typical weather patterns, peak tourist windows, cultural festivals,
            and ideal activities.
          </p>
        </div>
      </div>

      <div className="section-wrap mt-10">
        {/* Best This Month */}
        <section>
          <h2 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            Ideal Destinations in {data.currentMonthName}
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(data.bestThisMonth || []).slice(0, 8).map((d) => (
              <Link
                key={d.slug}
                to={`/destinations/${d.slug}`}
                className="card-premium group overflow-hidden p-0"
              >
                <div className="relative h-36 overflow-hidden">
                  <img src={d.image} alt={d.name} className="h-full w-full object-cover transition group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/75 to-transparent" />
                  <div className="absolute bottom-3 left-3 text-white">
                    <div className="font-extrabold">{d.name}</div>
                    <div className="text-[11px] text-skybrand-200">{d.country}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3.5 text-xs">
                  <span className="font-semibold text-slate-600">{d.weatherProfile?.avgTempC}°C typical</span>
                  <span className="font-extrabold text-skybrand-600">{formatINR(d.startingPriceINR)}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Season Tabs */}
        <section className="mt-16">
          <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
            {data.seasons.map((s) => {
              const Icon = SEASON_ICONS[s.season] || Sun;
              return (
                <button
                  key={s.season}
                  type="button"
                  onClick={() => setActiveSeason(s.season)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                    activeSeason === s.season
                      ? 'bg-navy-900 text-white shadow-soft'
                      : 'bg-white text-navy-800 ring-1 ring-slate-200 hover:bg-skybrand-50'
                  }`}
                >
                  <Icon className="h-4 w-4 text-skybrand-400" />
                  {s.season}
                  {s.isCurrentSeason && (
                    <span className="rounded-full bg-skybrand-500 px-2 py-0.5 text-[10px] text-white">Now</span>
                  )}
                </button>
              );
            })}
          </div>

          {selected && (
            <div className="mt-6 overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-elevated">
              <div className="grid lg:grid-cols-12">
                <div className="relative min-h-[260px] lg:col-span-5">
                  <img src={selected.image} alt={selected.season} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/20 to-transparent" />
                  <div className="absolute bottom-6 left-6 right-6 text-white">
                    <span className="rounded-full bg-skybrand-500 px-3 py-1 text-xs font-bold">{selected.monthsLabel}</span>
                    <h3 className="mt-2 font-display text-3xl font-bold">{selected.season} Escapes</h3>
                  </div>
                </div>
                <div className="p-6 lg:col-span-7 lg:p-8">
                  <h4 className="text-xl font-extrabold text-navy-900">{selected.headline}</h4>
                  <p className="mt-2 text-sm text-slate-600">{selected.description}</p>
                  <p className="mt-3 rounded-2xl bg-skybrand-50 p-3.5 text-xs font-medium text-skybrand-900">
                    <strong>Weather Conditions:</strong> {selected.weatherSummary}
                  </p>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div>
                      <h5 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Festivals &amp; Events</h5>
                      <ul className="mt-2 space-y-1 text-sm text-navy-800">
                        {(selected.festivals || []).map((f) => <li key={f}>• {f}</li>)}
                      </ul>
                    </div>
                    <div>
                      <h5 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Seasonal Activities</h5>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(selected.activities || []).map((a) => <span key={a} className="badge-sky">{a}</span>)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <h5 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Recommended Destinations</h5>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(selected.destinations || []).map((d) => (
                        <Link
                          key={d.slug}
                          to={`/destinations/${d.slug}`}
                          className="inline-flex items-center gap-1 rounded-full bg-navy-900 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-skybrand-600"
                        >
                          {d.name} <ArrowRight className="h-3 w-3" />
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
