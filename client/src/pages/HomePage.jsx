import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  Compass,
  ShieldCheck,
  Sparkles,
  Headphones,
  Wallet,
  Users,
  Heart,
  GraduationCap,
  Briefcase,
  UserCheck,
  Baby,
  Star,
  CalendarDays,
  MapPin,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import { formatINR } from '../utils/format';
import DestinationCard from '../components/DestinationCard';
import PackageCard from '../components/PackageCard';
import { LoadingState } from '../components/LoadingState';

const GROUP_CATEGORIES = [
  { key: 'Family', label: 'Family Trips', desc: 'Safe resorts, meals & kid-friendly pacing', icon: Baby, color: 'from-emerald-500 to-teal-600' },
  { key: 'Friends', label: 'Friends Groups', desc: 'Camping, beaches, trekking & squad savings', icon: Users, color: 'from-amber-500 to-orange-500' },
  { key: 'Couple', label: 'Couple Escapes', desc: 'Scenic villas, private dining & romance', icon: Heart, color: 'from-rose-500 to-pink-600' },
  { key: 'Solo', label: 'Solo Travel', desc: 'Safe boutique stays & flexible tours', icon: UserCheck, color: 'from-violet-500 to-indigo-600' },
  { key: 'Student', label: 'Student Tours', desc: 'Educational, heritage & affordable stays', icon: GraduationCap, color: 'from-skybrand-500 to-blue-600' },
  { key: 'Corporate', label: 'Corporate Offsites', desc: 'Conferences, team building & galas', icon: Briefcase, color: 'from-navy-800 to-navy-950' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchRegion, setSearchRegion] = useState('All');
  const [destinations, setDestinations] = useState([]);
  const [packages, setPackages] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [seasonal, setSeasonal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [dRes, pRes, rRes, sRes] = await Promise.all([
          apiFetch('/destinations?popular=true'),
          apiFetch('/packages?featured=true'),
          apiFetch('/reviews?limit=6'),
          apiFetch('/planner/seasonal'),
        ]);
        if (!active) return;
        setDestinations(dRes.destinations || []);
        setPackages(pRes.packages || []);
        setReviews(rRes.reviews || []);
        setSeasonal(sRes);
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    if (searchRegion !== 'All') params.set('region', searchRegion);
    navigate(`/destinations?${params.toString()}`);
  };

  const handleNewsletter = async (e) => {
    e.preventDefault();
    setNewsletterMsg(null);
    try {
      const res = await apiFetch('/search/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail, source: 'homepage' }),
      });
      setNewsletterMsg({ ok: true, text: res.message });
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterMsg({ ok: false, text: err.message });
    }
  };

  const currentSeason = seasonal?.seasons?.find((s) => s.isCurrentSeason) || seasonal?.seasons?.[0];

  return (
    <div className="bg-slate-50">
      {/* HERO */}
      <section className="relative flex min-h-[90vh] items-center overflow-hidden bg-navy-950 pt-24 pb-16">
        <img
          src="https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&w=1920&q=85"
          alt="Crystal blue tropical horizon"
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-navy-950/90 via-navy-900/65 to-skybrand-900/45" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-skybrand-400/20 blur-3xl" />

        <div className="section-wrap relative z-10 w-full">
          <div className="max-w-3xl animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-skybrand-200 backdrop-blur">
              <Compass className="h-3.5 w-3.5" />
              20+ Curated Destinations &middot; Smart Trip Planning
            </span>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Explore the World,{' '}
              <span className="bg-gradient-to-r from-skybrand-300 via-sky-200 to-white bg-clip-text text-transparent">
                Discover Yourself.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-lg font-medium text-skybrand-100/95 sm:text-xl">
              Your journey begins with us. Plan smarter itineraries, compare transparent all-inclusive packages, and book
              seamless getaways across India and worldwide.
            </p>

            {/* Hero Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-8 flex flex-col gap-2 rounded-3xl border border-white/20 bg-white/95 p-2.5 shadow-elevated backdrop-blur md:flex-row md:items-center"
            >
              <div className="flex flex-1 items-center gap-2.5 px-3 py-2">
                <Search className="h-5 w-5 shrink-0 text-skybrand-600" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Where do you want to go? (e.g., Kashmir, Bali, Paris)"
                  className="w-full bg-transparent text-sm font-medium text-navy-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2 border-t border-slate-200 pt-2 md:border-l md:border-t-0 md:pl-3 md:pt-0">
                <select
                  value={searchRegion}
                  onChange={(e) => setSearchRegion(e.target.value)}
                  aria-label="Region filter"
                  className="rounded-xl bg-slate-100 px-3 py-2.5 text-sm font-semibold text-navy-900 focus:outline-none focus:ring-2 focus:ring-skybrand-300"
                >
                  <option value="All">All Regions</option>
                  <option value="India">India</option>
                  <option value="International">International</option>
                </select>
                <button type="submit" className="btn-primary whitespace-nowrap px-6 py-2.5">
                  Search
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>

            {/* Hero CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link to="/destinations" className="btn-primary px-7 py-3.5 text-sm">
                Explore Destinations
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/packages"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white hover:text-navy-900"
              >
                Discover Packages
              </Link>
              <Link
                to="/planner"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-skybrand-200 transition hover:text-white"
              >
                <Sparkles className="h-4 w-4" />
                Try Smart Trip Planner
              </Link>
            </div>

            {/* Trust Stats */}
            <div className="mt-12 grid max-w-2xl grid-cols-3 gap-4 border-t border-white/15 pt-6 text-white">
              <div>
                <div className="text-2xl font-extrabold text-skybrand-300 sm:text-3xl">20+</div>
                <div className="text-xs font-medium text-slate-200">India &amp; Global Hubs</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-skybrand-300 sm:text-3xl">6</div>
                <div className="text-xs font-medium text-slate-200">Tailored Group Styles</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-skybrand-300 sm:text-3xl">100%</div>
                <div className="text-xs font-medium text-slate-200">Transparent Estimates</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* POPULAR DESTINATIONS */}
      <section className="section-wrap py-20">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="badge-sky">
              <MapPin className="h-3.5 w-3.5" />
              Popular Destinations
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
              Iconic Places Travelers Love
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-600">
              Handpicked Indian valleys, coastal paradises, and world-famous cities with transparent estimated budgets.
            </p>
          </div>
          <Link to="/destinations" className="btn-outline">
            View All 20 Destinations
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <LoadingState />
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {destinations.slice(0, 8).map((dest) => (
              <DestinationCard key={dest._id} destination={dest} />
            ))}
          </div>
        )}
      </section>

      {/* BEST PLACES INDIA & INTERNATIONAL SPLIT */}
      <section className="bg-white py-20">
        <div className="section-wrap">
          <div className="grid gap-6 lg:grid-cols-2">
            <Link
              to="/best-places?region=India"
              className="group relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-[2rem] bg-navy-900 p-8 text-white shadow-elevated"
            >
              <img
                src="https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1200&q=80"
                alt="Best Places in India"
                className="absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/35 to-transparent" />
              <div className="relative z-10">
                <span className="rounded-full bg-skybrand-500 px-3 py-1 text-xs font-bold">10 Must-Visit Places</span>
                <h3 className="mt-3 font-display text-3xl font-bold">Best of India</h3>
                <p className="mt-2 max-w-md text-sm text-skybrand-100">
                  Kashmir, Manali, Goa, Kerala, Ladakh, Jaipur, Shimla, Rishikesh, Meghalaya &amp; Andaman Islands.
                </p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-skybrand-300 group-hover:gap-3 transition-all">
                  Explore India Guide <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>

            <Link
              to="/best-places?region=International"
              className="group relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-[2rem] bg-navy-900 p-8 text-white shadow-elevated"
            >
              <img
                src="https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1200&q=80"
                alt="Best International Destinations"
                className="absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/35 to-transparent" />
              <div className="relative z-10">
                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-navy-900">10 Global Icons</span>
                <h3 className="mt-3 font-display text-3xl font-bold">Best International</h3>
                <p className="mt-2 max-w-md text-sm text-skybrand-100">
                  Switzerland, Dubai, Bali, Maldives, Paris, Singapore, Thailand, Japan, Italy &amp; Malaysia.
                </p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-skybrand-300 group-hover:gap-3 transition-all">
                  Explore Global Guide <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* FEATURED TRAVEL PACKAGES */}
      <section className="section-wrap py-20">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="badge-sky">All-Inclusive Packages</span>
            <h2 className="mt-3 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
              Featured Travel Packages
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-600">
              Every package details transport, accommodation, meals, sightseeing, guides, tickets, and clear exclusions.
            </p>
          </div>
          <Link to="/packages" className="btn-navy">
            Filter All Packages
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {packages.slice(0, 6).map((pkg) => (
            <PackageCard key={pkg._id} pkg={pkg} travellerCount={2} />
          ))}
        </div>
      </section>

      {/* GROUP CATEGORIES */}
      <section className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-900 py-20 text-white">
        <div className="section-wrap">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-1 text-xs font-semibold text-skybrand-200 ring-1 ring-white/20">
              Designed For Every Crew
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold sm:text-4xl">
              Complete Packages By Group Style
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-skybrand-100/85">
              Whether you are organizing a multi-generation family trip, a college tour, a romantic villa escape, or a
              corporate summit, we have you covered.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GROUP_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.key}
                  to={`/packages?category=${cat.key}`}
                  className="group flex items-start gap-4 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur transition hover:-translate-y-1 hover:border-skybrand-400/50 hover:bg-white/10"
                >
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${cat.color} text-white shadow-soft`}>
                    <Icon className="h-6 w-6" />
                  </span>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-white">{cat.label}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-skybrand-100/80">{cat.desc}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-skybrand-300 group-hover:gap-2 transition-all">
                      Browse {cat.key} <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SMART TRIP PLANNER SPOTLIGHT */}
      <section className="section-wrap py-20">
        <div className="overflow-hidden rounded-[2.5rem] border border-skybrand-100 bg-gradient-to-br from-skybrand-50 via-white to-sky-100/60 p-8 shadow-soft lg:p-14">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="badge-sky">
                <Sparkles className="h-3.5 w-3.5" />
                Smart Planning Ecosystem
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
                Build Your Complete Day-by-Day Itinerary in Seconds
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Select your origin, destination, dates, budget tier, transport, and stay preferences. Instantly generate
                a personalized itinerary with hidden gems, best visiting seasons, expense breakdowns, and interactive
                route maps.
              </p>
              <div className="mt-6 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                {[
                  'Day-by-day curated schedule',
                  'Famous attractions & hidden gems',
                  'Automated per-person & group budget',
                  'Save & share with group participants',
                ].map((pt) => (
                  <div key={pt} className="flex items-center gap-2 font-semibold text-navy-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-skybrand-600" />
                    {pt}
                  </div>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/planner" className="btn-primary">
                  Open Smart Trip Planner
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/custom-trip" className="btn-outline">
                  Custom Trip Builder
                </Link>
                <Link to="/custom-trip?tab=budget" className="btn-outline">
                  Budget Calculator
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:col-span-5">
              <div className="rounded-3xl bg-white p-5 shadow-soft">
                <CalendarDays className="h-7 w-7 text-skybrand-500" />
                <div className="mt-3 text-sm font-extrabold text-navy-900">Best Time Engine</div>
                <p className="mt-1 text-xs text-slate-500">Live month highlights, weather &amp; festivals.</p>
                <Link to="/best-time" className="mt-3 inline-block text-xs font-bold text-skybrand-600 hover:underline">
                  View {seasonal?.currentMonthName || 'Season'} &rarr;
                </Link>
              </div>
              <div className="rounded-3xl bg-navy-900 p-5 text-white shadow-soft">
                <MapPin className="h-7 w-7 text-skybrand-400" />
                <div className="mt-3 text-sm font-extrabold">Interactive Map</div>
                <p className="mt-1 text-xs text-slate-300">Routes, attractions, hotels &amp; distances.</p>
                <Link to="/map" className="mt-3 inline-block text-xs font-bold text-skybrand-300 hover:underline">
                  Open Map &rarr;
                </Link>
              </div>
              <div className="rounded-3xl bg-navy-900 p-5 text-white shadow-soft">
                <Users className="h-7 w-7 text-skybrand-400" />
                <div className="mt-3 text-sm font-extrabold">Group Trip Hub</div>
                <p className="mt-1 text-xs text-slate-300">Invite friends, track RSVP &amp; split expenses.</p>
                <Link to="/groups" className="mt-3 inline-block text-xs font-bold text-skybrand-300 hover:underline">
                  Start Group &rarr;
                </Link>
              </div>
              <div className="rounded-3xl bg-white p-5 shadow-soft">
                <Wallet className="h-7 w-7 text-skybrand-500" />
                <div className="mt-3 text-sm font-extrabold text-navy-900">Budget Calculator</div>
                <p className="mt-1 text-xs text-slate-500">Category breakdown &amp; money-saving swaps.</p>
                <Link to="/custom-trip?tab=budget" className="mt-3 inline-block text-xs font-bold text-skybrand-600 hover:underline">
                  Calculate &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BEST TIME THIS SEASON */}
      {currentSeason && (
        <section className="bg-white py-16">
          <div className="section-wrap">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="badge-sky">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Best Time in {seasonal?.currentMonthName}
                </span>
                <h2 className="mt-2 font-display text-3xl font-bold text-navy-900">
                  {currentSeason.headline}
                </h2>
                <p className="mt-1 max-w-2xl text-sm text-slate-600">{currentSeason.description}</p>
              </div>
              <Link to="/best-time" className="btn-outline">
                Full Seasonal Guide
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(seasonal?.bestThisMonth || []).slice(0, 4).map((d) => (
                <Link
                  key={d.slug}
                  to={`/destinations/${d.slug}`}
                  className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-slate-50 p-3 transition hover:border-skybrand-300 hover:bg-skybrand-50"
                >
                  <img src={d.image} alt={d.name} className="h-16 w-16 rounded-xl object-cover" />
                  <div className="min-w-0">
                    <div className="truncate font-bold text-navy-900">{d.name}</div>
                    <div className="text-xs text-slate-500">{d.country}</div>
                    <div className="mt-1 text-xs font-bold text-skybrand-600">
                      From {formatINR(d.startingPriceINR)}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* WHY CHOOSE US */}
      <section className="section-wrap py-20">
        <div className="text-center">
          <span className="badge-sky">Why Choose TravelWorld</span>
          <h2 className="mt-3 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
            Built Around Trust &amp; Transparency
          </h2>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: ShieldCheck, title: 'Honest Availability', text: 'Zero fake confirmations. Every booking request is saved transparently and verified before final confirmation.' },
            { icon: Wallet, title: 'Clear Pricing Breakdown', text: 'See per-person costs, group totals, taxes, inclusions, exclusions, and optional add-ons up front.' },
            { icon: Sparkles, title: 'Smart Planning Tools', text: 'Generate day-by-day itineraries, compare seasons, and calculate savings before you spend a rupee.' },
            { icon: Headphones, title: '24/7 Trip Support', text: 'From group trip coordination to custom itineraries, our travel desk stays reachable throughout your journey.' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-skybrand-50 text-skybrand-600">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-navy-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="bg-white py-20">
        <div className="section-wrap">
          <div className="text-center">
            <span className="badge-sky">Traveler Stories</span>
            <h2 className="mt-3 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
              Loved by Families, Couples &amp; Explorers
            </h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {reviews.slice(0, 3).map((rev) => (
              <article key={rev._id} className="flex flex-col rounded-3xl border border-slate-200 bg-slate-50 p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-amber-400" />
                    ))}
                  </div>
                  {rev.verifiedBooking && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      Verified Trip
                    </span>
                  )}
                </div>
                <h3 className="mt-3 text-base font-bold text-navy-900">{rev.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">&ldquo;{rev.comment}&rdquo;</p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 text-xs">
                  <span className="font-bold text-navy-900">{rev.authorName}</span>
                  <span className="font-semibold text-skybrand-600">
                    {rev.targetName} &middot; {rev.tripType}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="section-wrap py-20">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-r from-navy-900 via-navy-800 to-skybrand-700 px-6 py-14 text-center text-white shadow-elevated sm:px-12">
          <div className="mx-auto max-w-2xl">
            <h2 className="font-display text-3xl font-bold sm:text-4xl">
              Get Seasonal Guides &amp; Curated Deals
            </h2>
            <p className="mt-3 text-sm text-skybrand-100 sm:text-base">
              Join travelers receiving monthly weather picks, hidden gem itineraries, and early-bird package updates.
            </p>
            <form onSubmit={handleNewsletter} className="mx-auto mt-8 flex max-w-md flex-col gap-2.5 sm:flex-row">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 rounded-full bg-white px-5 py-3 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-skybrand-300"
              />
              <button type="submit" className="btn-primary whitespace-nowrap bg-skybrand-400 px-6 py-3">
                Subscribe
                <Send className="h-4 w-4" />
              </button>
            </form>
            {newsletterMsg && (
              <p className={`mt-3 text-xs font-semibold ${newsletterMsg.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                {newsletterMsg.text}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
