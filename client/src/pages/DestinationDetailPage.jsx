import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Star,
  Clock,
  Calendar,
  CloudSun,
  Heart,
  Sparkles,
  ShieldCheck,
  Utensils,
  Lightbulb,
  Compass,
  Building2,
  ArrowRight,
  CheckCircle2,
  Camera,
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import { formatINR, formatDate } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import TravelMap from '../components/TravelMap';
import PackageCard from '../components/PackageCard';
import { LoadingState, ErrorBanner } from '../components/LoadingState';

export default function DestinationDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isInWishlist, toggleWishlist } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Review form
  const [revForm, setRevForm] = useState({ authorName: '', rating: 5, title: '', comment: '', photoUrl: '', tripType: 'Family' });
  const [revMsg, setRevMsg] = useState(null);
  const [submittingRev, setSubmittingRev] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/destinations/${slug}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingRev(true);
    setRevMsg(null);
    try {
      await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          authorName: user?.name || revForm.authorName,
          targetType: 'destination',
          targetSlug: slug,
          targetName: data?.destination?.name,
          rating: revForm.rating,
          title: revForm.title,
          comment: revForm.comment,
          tripType: revForm.tripType,
          photos: revForm.photoUrl.trim() ? [revForm.photoUrl.trim()] : [],
        }),
      });
      setRevMsg({ ok: true, text: 'Thanks for sharing your travel experience!' });
      setRevForm({ authorName: '', rating: 5, title: '', comment: '', photoUrl: '', tripType: 'Family' });
      loadData();
    } catch (err) {
      setRevMsg({ ok: false, text: err.message });
    } finally {
      setSubmittingRev(false);
    }
  };

  if (loading) return <div className="pt-28"><LoadingState label="Loading destination guide..." /></div>;
  if (error || !data) return <div className="section-wrap pt-28 pb-20"><ErrorBanner message={error} onRetry={loadData} /></div>;

  const { destination: d, weather, countryInfo, relatedPackages, reviews } = data;
  const saved = isInWishlist(d._id);

  const mapMarkers = [
    {
      lat: d.coordinates.lat,
      lng: d.coordinates.lng,
      type: 'destination',
      title: d.name,
      subtitle: d.tagline,
      meta: `Est. from ${formatINR(d.startingPriceINR)}`,
    },
    ...(d.pointsOfInterest || []).map((p) => ({
      lat: p.lat,
      lng: p.lng,
      type: p.type,
      title: p.name,
      subtitle: p.description,
      meta: p.priceRange,
    })),
  ];

  return (
    <div className="min-h-screen bg-slate-50 pt-20 pb-20">
      {/* Hero */}
      <section className="relative flex min-h-[430px] items-end overflow-hidden bg-navy-950">
        <img src={d.image} alt={d.name} className="absolute inset-0 h-full w-full object-cover opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/45 to-transparent" />
        <div className="section-wrap relative z-10 w-full py-12 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-skybrand-500 px-3 py-1 text-xs font-bold">{d.region}</span>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">{d.category}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-navy-950/60 px-3 py-1 text-xs font-bold backdrop-blur">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {d.rating?.toFixed(1)} ({d.reviewCount || reviews.length} reviews)
            </span>
          </div>
          <div className="mt-4 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h1 className="font-display text-4xl font-bold sm:text-6xl">{d.name}</h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-skybrand-100">
                <MapPin className="h-4 w-4" /> {d.country} &middot; {d.tagline}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={async () => {
                  const res = await toggleWishlist(d._id);
                  if (res?.requiresAuth) navigate('/login');
                }}
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white hover:text-navy-900"
              >
                <Heart className={`h-4 w-4 ${saved ? 'fill-rose-500 text-rose-500' : ''}`} />
                {saved ? 'Saved' : 'Save'}
              </button>
              <Link to={`/planner?destination=${d.slug}`} className="btn-primary">
                <Sparkles className="h-4 w-4" />
                Plan Smart Trip
              </Link>
              <Link to={`/booking?destination=${encodeURIComponent(d.name)}`} className="btn-outline border-white bg-white text-navy-900">
                Request Booking
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="section-wrap mt-10 grid gap-8 lg:grid-cols-12">
        {/* Main column */}
        <div className="space-y-8 lg:col-span-8">
          {/* Overview */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
            <h2 className="text-2xl font-extrabold text-navy-900">About {d.name}</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">{d.description}</p>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-skybrand-50 p-4">
                <Calendar className="h-5 w-5 text-skybrand-600" />
                <div className="mt-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Best Season</div>
                <div className="mt-0.5 text-sm font-bold text-navy-900">{d.bestSeason}</div>
              </div>
              <div className="rounded-2xl bg-skybrand-50 p-4">
                <Clock className="h-5 w-5 text-skybrand-600" />
                <div className="mt-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Ideal Duration</div>
                <div className="mt-0.5 text-sm font-bold text-navy-900">{d.recommendedDuration}</div>
              </div>
              <div className="rounded-2xl bg-skybrand-50 p-4">
                <Compass className="h-5 w-5 text-skybrand-600" />
                <div className="mt-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Est. Daily Budget</div>
                <div className="mt-0.5 text-sm font-bold text-navy-900">
                  {formatINR(d.estimatedDailyBudgetINR?.budget)} – {formatINR(d.estimatedDailyBudgetINR?.luxury)}
                </div>
              </div>
            </div>
          </div>

          {/* Attractions & Hidden Gems */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
              <h3 className="text-lg font-extrabold text-navy-900">Best Tourist Attractions</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                {(d.attractions || []).map((a) => (
                  <li key={a} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-skybrand-500" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
              <h3 className="text-lg font-extrabold text-navy-900">Hidden Gems &amp; Nearby</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {(d.hiddenGems || []).map((g) => (
                  <span key={g} className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                    {g}
                  </span>
                ))}
              </div>
              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Nearby Excursions</p>
                <p className="mt-1 text-sm text-slate-600">{(d.nearbyAttractions || []).join(' • ')}</p>
              </div>
            </div>
          </div>

          {/* Activities, Culture & Safety */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
            <h3 className="text-lg font-extrabold text-navy-900">Popular Activities</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {(d.activities || []).map((act) => (
                <span key={act} className="badge-sky">{act}</span>
              ))}
            </div>

            <div className="mt-6 grid gap-6 border-t border-slate-100 pt-6 md:grid-cols-2">
              <div>
                <h4 className="flex items-center gap-2 text-sm font-extrabold text-navy-900">
                  <Utensils className="h-4 w-4 text-skybrand-600" /> Food &amp; Local Culture
                </h4>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{d.foodAndCulture}</p>
              </div>
              <div>
                <h4 className="flex items-center gap-2 text-sm font-extrabold text-navy-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" /> Safety Information
                </h4>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{d.safetyInfo}</p>
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-slate-50 p-4">
              <h4 className="flex items-center gap-2 text-sm font-extrabold text-navy-900">
                <Lightbulb className="h-4 w-4 text-amber-500" /> Essential Travel Tips
              </h4>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
                {(d.travelTips || []).map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Interactive Map */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-navy-900">Interactive Map of {d.name}</h3>
                <p className="text-xs text-slate-500">Attractions, recommended stays, and dining markers.</p>
              </div>
              <Link to="/map" className="text-xs font-bold text-skybrand-600 hover:underline">
                Open Full Route Map &rarr;
              </Link>
            </div>
            <TravelMap center={[d.coordinates.lat, d.coordinates.lng]} zoom={10} markers={mapMarkers} heightClass="h-[360px]" />
          </div>

          {/* Reviews */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
            <h3 className="text-xl font-extrabold text-navy-900">Traveler Reviews ({reviews.length})</h3>
            <div className="mt-5 space-y-4">
              {reviews.map((r) => (
                <div key={r._id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-navy-900">{r.authorName}</div>
                    <div className="flex items-center gap-1 text-xs text-amber-500">
                      <Star className="h-3.5 w-3.5 fill-amber-400" /> {r.rating}/5
                    </div>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-navy-800">{r.title}</div>
                  <p className="mt-1 text-sm text-slate-600">{r.comment}</p>
                  {r.photos?.length > 0 && (
                    <div className="mt-3 flex gap-2">
                      {r.photos.map((url, idx) => (
                        <img key={idx} src={url} alt="Traveler upload" className="h-16 w-24 rounded-xl object-cover" />
                      ))}
                    </div>
                  )}
                  <div className="mt-2 text-[11px] text-slate-400">
                    {r.tripType} Trip &middot; {formatDate(r.createdAt)}
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleReviewSubmit} className="mt-6 space-y-3 border-t border-slate-200 pt-6">
              <h4 className="text-sm font-extrabold text-navy-900">Share Your Experience</h4>
              <div className="grid gap-3 sm:grid-cols-3">
                {!user && (
                  <input
                    required
                    placeholder="Your name"
                    value={revForm.authorName}
                    onChange={(e) => setRevForm({ ...revForm, authorName: e.target.value })}
                    className="input-field"
                  />
                )}
                <select
                  value={revForm.rating}
                  onChange={(e) => setRevForm({ ...revForm, rating: Number(e.target.value) })}
                  className="input-field"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Stars</option>
                  ))}
                </select>
                <select
                  value={revForm.tripType}
                  onChange={(e) => setRevForm({ ...revForm, tripType: e.target.value })}
                  className="input-field"
                >
                  {['Family', 'Couple', 'Friends', 'Solo', 'Corporate', 'Student'].map((t) => (
                    <option key={t} value={t}>{t} Trip</option>
                  ))}
                </select>
              </div>
              <input
                required
                placeholder="Headline for your review"
                value={revForm.title}
                onChange={(e) => setRevForm({ ...revForm, title: e.target.value })}
                className="input-field"
              />
              <textarea
                required
                rows={3}
                placeholder="Tell fellow travelers what you loved and any helpful tips..."
                value={revForm.comment}
                onChange={(e) => setRevForm({ ...revForm, comment: e.target.value })}
                className="input-field"
              />
              <div className="relative">
                <Camera className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="url"
                  placeholder="Optional travel photo URL (https://...)"
                  value={revForm.photoUrl}
                  onChange={(e) => setRevForm({ ...revForm, photoUrl: e.target.value })}
                  className="input-field pl-10"
                />
              </div>
              {revMsg && (
                <p className={`text-xs font-semibold ${revMsg.ok ? 'text-emerald-600' : 'text-rose-600'}`}>{revMsg.text}</p>
              )}
              <button type="submit" disabled={submittingRev} className="btn-primary">
                {submittingRev ? 'Posting...' : 'Post Review'}
              </button>
            </form>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 lg:col-span-4">
          {/* Weather Widget */}
          <div className="rounded-3xl bg-gradient-to-br from-navy-900 to-skybrand-700 p-6 text-white shadow-elevated">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-skybrand-200">
                <CloudSun className="h-4 w-4" />
                {weather?.isLive ? 'Live Weather' : 'Climate Profile'}
              </span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold">
                {weather?.providerLabel || (weather?.isLive ? 'Live' : 'Seasonal Est.')}
              </span>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold">{weather?.tempC ?? 24}°C</span>
              <span className="text-sm text-skybrand-100">{weather?.condition}</span>
            </div>
            <div className="mt-3 text-xs text-skybrand-100/90">
              Climate: {weather?.climate} &middot; Humidity: {weather?.humidity}% &middot; Wind: {weather?.windKph} km/h
            </div>
            {weather?.forecast?.length > 0 && (
              <div className="mt-4 grid grid-cols-5 gap-1.5 border-t border-white/15 pt-3 text-center text-[10px]">
                {weather.forecast.slice(0, 5).map((f) => (
                  <div key={f.date} className="rounded-xl bg-white/10 p-1.5">
                    <div className="font-bold text-skybrand-200">{f.date.slice(5)}</div>
                    <div className="mt-0.5 font-extrabold">{f.maxC}°</div>
                    <div className="text-skybrand-100/75">{f.minC}°</div>
                  </div>
                ))}
              </div>
            )}
            {!weather?.isLive && (
              <p className="mt-3 rounded-xl bg-white/10 p-2.5 text-[11px] text-skybrand-100">
                Typical seasonal average shown (live weather temporarily unavailable).
              </p>
            )}
          </div>

          {/* Live Country Info (REST Countries API) */}
          {countryInfo && (
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {countryInfo.flagUrl && <img src={countryInfo.flagUrl} alt={countryInfo.name} className="h-5 w-7 rounded object-cover shadow-sm" />}
                  <strong className="text-sm text-navy-900">{countryInfo.name} Info</strong>
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Live API</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-slate-600">
                <div><span className="text-slate-400">Capital:</span> <strong className="block text-navy-900">{countryInfo.capital || '—'}</strong></div>
                <div><span className="text-slate-400">Currency:</span> <strong className="block text-navy-900">{countryInfo.currency || '—'}</strong></div>
                <div><span className="text-slate-400">Dial Code:</span> <strong className="block text-navy-900">{countryInfo.callingCode || '—'}</strong></div>
                <div><span className="text-slate-400">Timezone:</span> <strong className="block text-navy-900">{countryInfo.timezone || '—'}</strong></div>
              </div>
              {countryInfo.languages?.length > 0 && (
                <div className="mt-2 border-t border-slate-100 pt-2 text-slate-500">
                  Languages: <strong className="text-navy-900">{countryInfo.languages.join(', ')}</strong>
                </div>
              )}
            </div>
          )}

          {/* Budget Summary Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-400">Estimated Starting Price</h3>
            <div className="mt-1 text-3xl font-extrabold text-navy-900">{formatINR(d.startingPriceINR)}</div>
            <p className="text-xs text-slate-500">Per person estimate — excludes live airline fare changes.</p>

            <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between"><span className="text-slate-600">Budget / day</span><span className="font-bold">{formatINR(d.estimatedDailyBudgetINR?.budget)}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Standard / day</span><span className="font-bold">{formatINR(d.estimatedDailyBudgetINR?.standard)}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Luxury / day</span><span className="font-bold">{formatINR(d.estimatedDailyBudgetINR?.luxury)}</span></div>
            </div>

            <div className="mt-5 space-y-2.5">
              <Link to={`/planner?destination=${d.slug}`} className="btn-primary w-full">
                Generate Custom Itinerary
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to={`/live-search?destination=${encodeURIComponent(d.name)}`} className="btn-outline w-full">
                Search Sample Hotels &amp; Flights
              </Link>
            </div>
          </div>

          {/* Stays Recommendations */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
              <Building2 className="h-4 w-4 text-skybrand-600" /> Accommodation Ideas
            </h3>
            <div className="mt-4 space-y-3">
              {(d.accommodations || []).map((acc) => (
                <div key={acc.name} className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 text-sm">
                  <div>
                    <div className="font-bold text-navy-900">{acc.name}</div>
                    <div className="text-xs text-slate-500">{acc.tier} Tier</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-skybrand-700">{formatINR(acc.estimatedPerNightINR)}</div>
                    <div className="text-[10px] text-slate-400">est./night</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Related Packages */}
      {relatedPackages?.length > 0 && (
        <section className="section-wrap mt-16">
          <h2 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            Curated Packages for {d.name}
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {relatedPackages.map((pkg) => (
              <PackageCard key={pkg._id} pkg={pkg} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
