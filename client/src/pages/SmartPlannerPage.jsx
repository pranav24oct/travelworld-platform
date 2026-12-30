import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Calendar,
  MapPin,
  Wallet,
  Bookmark,
  Printer,
  CheckCircle2,
  Lightbulb,
  ArrowRight,
  Compass,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import { formatINR } from '../utils/format';
import { useAuth } from '../context/AuthContext';

export default function SmartPlannerPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [destinations, setDestinations] = useState([]);
  const [form, setForm] = useState({
    origin: 'Delhi',
    destinationSlug: searchParams.get('destination') || 'kashmir',
    startDate: '2027-03-15',
    returnDate: '2027-03-20',
    travellers: 2,
    category: 'Balanced',
    budgetTier: 'Standard',
    transport: 'Flight',
    accommodation: '3-4 Star Hotel',
  });
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saveMsg, setSaveMsg] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/destinations')
      .then((res) => setDestinations(res.destinations || []))
      .catch(() => {});
  }, []);

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');
    setSaveMsg(null);
    try {
      const data = await apiFetch('/planner/generate', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setPlan(data.plan);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleGenerate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveTrip = async () => {
    if (!user) {
      navigate('/login?next=/planner');
      return;
    }
    if (!plan) return;
    setSaveMsg(null);
    try {
      await apiFetch('/planner/saved', {
        method: 'POST',
        body: JSON.stringify({
          title: `${plan.summary.destinationName} ${plan.summary.days}-Day ${plan.summary.category} Trip`,
          origin: plan.summary.origin,
          destination: plan.summary.destinationName,
          destinationSlug: plan.summary.destinationSlug,
          startDate: plan.summary.startDate,
          returnDate: plan.summary.returnDate,
          travellers: plan.summary.travellers,
          category: plan.summary.category,
          budgetTier: plan.summary.budgetTier,
          transport: plan.summary.transport,
          accommodation: plan.summary.accommodation,
          itinerary: plan.itinerary,
          estimatedCost: plan.estimatedCost,
        }),
      });
      setSaveMsg({ ok: true, text: 'Trip saved to your dashboard!' });
    } catch (err) {
      setSaveMsg({ ok: false, text: err.message });
    }
  };

  const breakdownEntries = plan
    ? Object.entries(plan.estimatedCost.breakdownPerPerson)
    : [];

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-700 py-14 text-white no-print">
        <div className="section-wrap">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-skybrand-200">
            <Sparkles className="h-3.5 w-3.5" />
            Smart Trip Planner
          </span>
          <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">
            Plan Your Complete Journey
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-skybrand-100/90 sm:text-base">
            Configure origin, destination, dates, budget, transport, and stays to generate a day-by-day itinerary with
            hidden gems, seasonal tips, and itemized estimated costs.
          </p>
        </div>
      </div>

      <div className="section-wrap mt-8 grid gap-8 lg:grid-cols-12">
        {/* Input Form */}
        <form
          onSubmit={handleGenerate}
          className="h-fit space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-elevated lg:col-span-4 no-print"
        >
          <h2 className="text-lg font-extrabold text-navy-900">Trip Preferences</h2>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Starting Location</label>
            <input
              required
              value={form.origin}
              onChange={(e) => setForm({ ...form, origin: e.target.value })}
              className="input-field mt-1"
              placeholder="e.g., Delhi, Mumbai, Bengaluru"
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Destination</label>
            <select
              value={form.destinationSlug}
              onChange={(e) => setForm({ ...form, destinationSlug: e.target.value })}
              className="input-field mt-1"
            >
              {destinations.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name}, {d.country} ({d.region})
                </option>
              ))}
              {destinations.length === 0 && <option value="kashmir">Kashmir, India</option>}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Return Date</label>
              <input
                type="date"
                value={form.returnDate}
                onChange={(e) => setForm({ ...form, returnDate: e.target.value })}
                className="input-field mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Travellers</label>
              <input
                type="number"
                min={1}
                max={40}
                value={form.travellers}
                onChange={(e) => setForm({ ...form, travellers: Math.max(1, Number(e.target.value) || 1) })}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field mt-1"
              >
                {['Balanced', 'Adventure', 'Family', 'Romantic', 'Cultural', 'Relaxation', 'Backpacking'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Preferred Budget</label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {['Budget', 'Standard', 'Luxury'].map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setForm({ ...form, budgetTier: tier })}
                  className={`rounded-xl py-2.5 text-xs font-bold transition ${
                    form.budgetTier === tier
                      ? 'bg-navy-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-skybrand-50'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Transportation</label>
            <select
              value={form.transport}
              onChange={(e) => setForm({ ...form, transport: e.target.value })}
              className="input-field mt-1"
            >
              {['Flight', 'Train', 'Bus', 'Private Cab', 'Self Drive'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Accommodation</label>
            <select
              value={form.accommodation}
              onChange={(e) => setForm({ ...form, accommodation: e.target.value })}
              className="input-field mt-1"
            >
              {['Hostel / Homestay', '3-4 Star Hotel', 'Boutique Resort', 'Luxury 5-Star'].map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </div>

          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            <Sparkles className="h-4 w-4" />
            {loading ? 'Generating Itinerary...' : 'Generate Smart Itinerary'}
          </button>
        </form>

        {/* Output Plan */}
        <div className="space-y-6 lg:col-span-8">
          {!plan ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center">
              <Compass className="mx-auto h-10 w-10 text-skybrand-400" />
              <h3 className="mt-3 text-lg font-bold text-navy-900">Your itinerary will appear here</h3>
              <p className="mt-1 text-sm text-slate-500">Choose your travel preferences and hit generate.</p>
            </div>
          ) : (
            <>
              {/* Plan Header */}
              <div className="rounded-3xl bg-gradient-to-br from-navy-900 to-skybrand-800 p-6 text-white shadow-elevated sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-skybrand-200">
                      <Calendar className="h-3.5 w-3.5" />
                      {plan.summary.days} Days / {plan.summary.nights} Nights &middot; {plan.summary.travellers} Travellers
                    </span>
                    <h2 className="mt-3 font-display text-3xl font-bold">
                      {plan.summary.origin} &rarr; {plan.summary.destinationName}
                    </h2>
                    <p className="mt-1 text-sm text-skybrand-100">
                      Best time to visit: <strong>{plan.summary.bestTimeToVisit}</strong> &middot; {plan.summary.transport} &middot; {plan.summary.accommodation}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 no-print">
                    <button onClick={handleSaveTrip} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white hover:text-navy-900">
                      <Bookmark className="h-3.5 w-3.5" /> Save Trip
                    </button>
                    <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white hover:text-navy-900">
                      <Printer className="h-3.5 w-3.5" /> Print
                    </button>
                  </div>
                </div>
                {saveMsg && (
                  <p className={`mt-3 text-xs font-bold ${saveMsg.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {saveMsg.text}
                  </p>
                )}

                <div className="mt-6 grid gap-4 border-t border-white/15 pt-5 sm:grid-cols-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-skybrand-200">Estimated Cost / Person</span>
                    <div className="text-3xl font-extrabold text-white">{formatINR(plan.estimatedCost.perPersonTotalINR)}</div>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-skybrand-200">Estimated Group Total ({plan.summary.travellers})</span>
                    <div className="text-3xl font-extrabold text-skybrand-300">{formatINR(plan.estimatedCost.groupTotalINR)}</div>
                  </div>
                </div>
              </div>

              {/* Cost Breakdown */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-lg font-extrabold text-navy-900">
                    <Wallet className="h-5 w-5 text-skybrand-600" /> Estimated Expense Breakdown (Per Person)
                  </h3>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">Estimated</span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {breakdownEntries.map(([key, val]) => (
                    <div key={key} className="rounded-2xl bg-slate-50 p-3.5">
                      <div className="text-xs font-semibold capitalize text-slate-500">
                        {key.replace(/([A-Z])/g, ' $1')}
                      </div>
                      <div className="mt-1 text-lg font-extrabold text-navy-900">{formatINR(val)}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-2xl bg-skybrand-50 p-4 text-xs text-skybrand-900">
                  <strong className="flex items-center gap-1.5 text-skybrand-800">
                    <Lightbulb className="h-4 w-4" /> Smart Ways to Save
                  </strong>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5">
                    {(plan.estimatedCost.budgetAlternatives || []).map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Day by Day */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                <h3 className="text-xl font-extrabold text-navy-900">Day-by-Day Itinerary</h3>
                <div className="mt-5 space-y-4">
                  {plan.itinerary.map((day) => (
                    <div key={day.day} className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-sm font-extrabold text-white">
                            D{day.day}
                          </span>
                          <h4 className="font-extrabold text-navy-900">{day.title}</h4>
                        </div>
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-skybrand-700 ring-1 ring-slate-200">
                          Est. {formatINR(day.estimatedDayCostINR)} / day
                        </span>
                      </div>
                      <div className="mt-4 grid gap-3 text-xs text-slate-600 sm:grid-cols-3">
                        <div className="rounded-xl bg-white p-3">
                          <span className="block font-extrabold text-skybrand-600">Morning</span>
                          <p className="mt-1">{day.morning}</p>
                        </div>
                        <div className="rounded-xl bg-white p-3">
                          <span className="block font-extrabold text-amber-600">Afternoon</span>
                          <p className="mt-1">{day.afternoon}</p>
                        </div>
                        <div className="rounded-xl bg-white p-3">
                          <span className="block font-extrabold text-navy-900">Evening</span>
                          <p className="mt-1">{day.evening}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Highlights */}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                  <h3 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
                    <MapPin className="h-4 w-4 text-skybrand-600" /> Famous Attractions &amp; Hidden Gems
                  </h3>
                  <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
                    {(plan.highlights.famousAttractions || []).map((a) => (
                      <li key={a} className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-skybrand-500" /> {a}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                    {(plan.highlights.hiddenGems || []).map((g) => (
                      <span key={g} className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                        Gem: {g}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                  <h3 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" /> Local Experiences &amp; Safety
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">{plan.highlights.foodAndCulture}</p>
                  <p className="mt-3 text-xs text-slate-500"><strong>Safety:</strong> {plan.highlights.safetyInfo}</p>
                  <Link
                    to={`/booking?destination=${encodeURIComponent(plan.summary.destinationName)}&travellers=${plan.summary.travellers}&estimate=${plan.estimatedCost.perPersonTotalINR}&date=${plan.summary.startDate || ''}`}
                    className="btn-primary mt-5 w-full no-print"
                  >
                    Turn This Plan Into a Booking Request
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
