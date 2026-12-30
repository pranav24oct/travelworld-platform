import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Calendar,
  Building2,
  CarFront,
  Utensils,
  MapPin,
  CheckCircle2,
  XCircle,
  Star,
  ShieldCheck,
  Users,
  ArrowRight,
  PlaneTakeoff,
  Ticket,
  Headphones,
  Compass,
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import { formatINR } from '../utils/format';
import { LoadingState, ErrorBanner } from '../components/LoadingState';

export default function PackageDetailPage() {
  const { slug } = useParams();
  const [pkg, setPkg] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [travellers, setTravellers] = useState(2);
  const [selectedOpts, setSelectedOpts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    setLoading(true);
    apiFetch(`/packages/${slug}`)
      .then((res) => {
        setPkg(res.package);
        setReviews(res.reviews || []);
        setTravellers(Math.max(res.package?.minTravellers || 2, 2));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="pt-28"><LoadingState /></div>;
  if (error || !pkg) return <div className="section-wrap pt-28 pb-20"><ErrorBanner message={error} /></div>;

  const toggleOpt = (optName) => {
    setSelectedOpts((prev) =>
      prev.includes(optName) ? prev.filter((x) => x !== optName) : [...prev, optName]
    );
  };

  const optTotal = (pkg.optionalServices || [])
    .filter((o) => selectedOpts.includes(o.name))
    .reduce((sum, o) => sum + o.priceINR, 0);

  const subtotal = pkg.pricePerPersonINR * travellers + optTotal;
  const estTaxes = Math.round(subtotal * 0.05);
  const grandTotal = subtotal + estTaxes;

  const serviceRows = [
    { icon: CarFront, label: '1. Transportation', value: pkg.serviceBreakdown?.transportation },
    { icon: Building2, label: '2. Hotel / Resort Stay', value: pkg.serviceBreakdown?.accommodation },
    { icon: Utensils, label: '3. Daily Meals', value: pkg.serviceBreakdown?.dailyMeals },
    { icon: MapPin, label: '4. Local Sightseeing', value: pkg.serviceBreakdown?.localSightseeing },
    { icon: Users, label: '5. Tour Guide', value: pkg.serviceBreakdown?.tourGuide },
    { icon: Ticket, label: '6. Entry Tickets', value: pkg.serviceBreakdown?.entryTickets },
    { icon: Compass, label: '7. Activities & Recreation', value: pkg.serviceBreakdown?.activities },
    { icon: PlaneTakeoff, label: '8. Airport / Station Transfers', value: pkg.serviceBreakdown?.pickupDrop },
    { icon: Headphones, label: '9. Travel Assistance', value: pkg.serviceBreakdown?.travelAssistance },
    { icon: ShieldCheck, label: '10. Taxes & Summary', value: pkg.serviceBreakdown?.inclusionsSummary },
  ];

  const bookQs = new URLSearchParams({
    package: pkg.slug,
    travellers: String(travellers),
    addons: selectedOpts.join('|'),
  });

  return (
    <div className="min-h-screen bg-slate-50 pt-20 pb-20">
      <section className="relative flex min-h-[380px] items-end bg-navy-950">
        <img src={pkg.image} alt={pkg.name} className="absolute inset-0 h-full w-full object-cover opacity-75" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/50 to-transparent" />
        <div className="section-wrap relative z-10 w-full py-10 text-white">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-skybrand-500 px-3 py-1 text-xs font-bold">{pkg.groupCategory} Package</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              <Calendar className="h-3.5 w-3.5" /> {pkg.durationLabel}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-navy-950/60 px-3 py-1 text-xs font-bold">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {pkg.rating?.toFixed(1)}
            </span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold sm:text-5xl">{pkg.name}</h1>
          <p className="mt-2 max-w-2xl text-sm text-skybrand-100">{pkg.summary}</p>
        </div>
      </section>

      <div className="section-wrap mt-10 grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          {/* Complete 10-Service Breakdown */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
            <h2 className="text-2xl font-extrabold text-navy-900">All-Inclusive Service Breakdown</h2>
            <p className="mt-1 text-xs text-slate-500">Every item clearly documented before you submit a booking request.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {serviceRows.map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.label} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-skybrand-700">
                      <Icon className="h-4 w-4" />
                      {row.label}
                    </div>
                    <p className="mt-1.5 text-sm text-navy-800">{row.value || 'Included as per itinerary'}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inclusions & Exclusions */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-6">
              <h3 className="text-base font-extrabold text-emerald-900">Included in Package</h3>
              <ul className="mt-3 space-y-2 text-sm text-emerald-900">
                {(pkg.inclusions || []).map((inc) => (
                  <li key={inc} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    {inc}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border border-rose-200 bg-rose-50/60 p-6">
              <h3 className="text-base font-extrabold text-rose-900">Not Included (Exclusions)</h3>
              <ul className="mt-3 space-y-2 text-sm text-rose-900">
                {(pkg.exclusions || []).map((exc) => (
                  <li key={exc} className="flex items-start gap-2">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    {exc}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Itinerary */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
            <h2 className="text-2xl font-extrabold text-navy-900">Day-by-Day Itinerary</h2>
            <div className="mt-6 space-y-4">
              {(pkg.itinerary || []).map((step) => (
                <div key={step.day} className="flex gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-navy-900 text-white">
                    <span className="text-[10px] font-semibold uppercase text-skybrand-300">Day</span>
                    <span className="text-lg font-extrabold leading-none">{step.day}</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-navy-900">{step.title}</h3>
                    <p className="mt-1 text-sm text-slate-600">{step.description}</p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold text-skybrand-700">
                      <span>Meals: {step.meals}</span>
                      <span>&middot;</span>
                      <span>Stay: {step.stay}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {reviews.length > 0 && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
              <h3 className="text-lg font-extrabold text-navy-900">Traveler Reviews</h3>
              <div className="mt-4 space-y-3">
                {reviews.map((r) => (
                  <div key={r._id} className="rounded-2xl bg-slate-50 p-4 text-sm">
                    <div className="flex items-center justify-between font-bold text-navy-900">
                      <span>{r.authorName}</span>
                      <span className="text-amber-500">{r.rating} ★</span>
                    </div>
                    <p className="mt-1 text-slate-600">{r.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Price Calculator Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-elevated">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Estimated Price</span>
                <div className="text-3xl font-extrabold text-navy-900">{formatINR(pkg.pricePerPersonINR)}</div>
                <span className="text-xs text-slate-500">per person</span>
              </div>
              {pkg.availableSlots > 0 && (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  {pkg.availableSlots} est. slots
                </span>
              )}
            </div>

            <div className="mt-5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Number of Travellers</label>
              <input
                type="number"
                min={1}
                max={pkg.maxTravellers || 30}
                value={travellers}
                onChange={(e) => setTravellers(Math.max(1, Number(e.target.value) || 1))}
                className="input-field mt-1.5 font-extrabold"
              />
            </div>

            {pkg.optionalServices?.length > 0 && (
              <div className="mt-5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Optional Add-ons (Additional Charges)
                </label>
                <div className="mt-2 space-y-2">
                  {pkg.optionalServices.map((opt) => (
                    <label
                      key={opt.name}
                      className="flex cursor-pointer items-start justify-between gap-2 rounded-2xl border border-slate-200 p-3 text-xs transition hover:border-skybrand-400"
                    >
                      <span className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={selectedOpts.includes(opt.name)}
                          onChange={() => toggleOpt(opt.name)}
                          className="mt-0.5 accent-skybrand-600"
                        />
                        <span>
                          <strong className="block text-navy-900">{opt.name}</strong>
                          <span className="text-slate-500">{opt.description}</span>
                        </span>
                      </span>
                      <span className="shrink-0 font-bold text-skybrand-700">+{formatINR(opt.priceINR)}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Base ({travellers} × {formatINR(pkg.pricePerPersonINR)})</span>
                <span className="font-bold">{formatINR(pkg.pricePerPersonINR * travellers)}</span>
              </div>
              {optTotal > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Optional add-ons</span>
                  <span className="font-bold">{formatINR(optTotal)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">Est. GST &amp; fees (5%)</span>
                <span className="font-bold">{formatINR(estTaxes)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-navy-900">
                <span>Estimated Total</span>
                <span className="text-skybrand-600">{formatINR(grandTotal)}</span>
              </div>
            </div>

            <Link to={`/booking?${bookQs.toString()}`} className="btn-primary mt-5 w-full py-3.5">
              Proceed to Booking Request
              <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-3 text-center text-[11px] text-slate-400">
              Submitting saves a booking request — final confirmation &amp; availability are verified separately.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
