import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Calculator, Wrench, Plus, Trash2, ArrowRight, Lightbulb, Wallet } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { formatINR } from '../utils/format';

const ACTIVITIES_CATALOG = [
  { name: 'Guided City Heritage Walk', cost: 1200 },
  { name: 'Sunset Boat / Cruise', cost: 2400 },
  { name: 'Adventure Water / Mountain Sport', cost: 3500 },
  { name: 'Local Food & Culinary Tour', cost: 1800 },
  { name: 'Spa & Wellness Session', cost: 2800 },
  { name: 'Private Day Excursion', cost: 4200 },
];

export default function CustomTripBudgetPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') === 'budget' ? 'budget' : 'builder');
  const [destinations, setDestinations] = useState([]);

  // Custom Trip Builder State
  const [selectedCities, setSelectedCities] = useState(['Kashmir']);
  const [cityToAdd, setCityToAdd] = useState('Manali');
  const [days, setDays] = useState(5);
  const [travellers, setTravellers] = useState(2);
  const [hotelTier, setHotelTier] = useState('standard');
  const [transportMode, setTransportMode] = useState('flight');
  const [mealPlan, setMealPlan] = useState('breakfast_dinner');
  const [targetBudget, setTargetBudget] = useState(80000);
  const [startDate, setStartDate] = useState('2027-04-10');
  const [activities, setActivities] = useState(['Guided City Heritage Walk', 'Sunset Boat / Cruise']);

  // Budget Calculator State
  const [calc, setCalc] = useState({
    travellers: 4,
    days: 5,
    transportPerPerson: 7500,
    hotelPerNightRoom: 4500,
    foodPerPersonDay: 900,
    sightseeingPerPerson: 2200,
    activitiesPerPerson: 2800,
    otherPerPerson: 1500,
  });

  useEffect(() => {
    apiFetch('/destinations')
      .then((res) => setDestinations(res.destinations || []))
      .catch(() => {});
  }, []);

  const switchTab = (next) => {
    setTab(next);
    setSearchParams(next === 'budget' ? { tab: 'budget' } : {}, { replace: true });
  };

  // Builder price calculation
  const hotelRates = { budget: 2200, standard: 5200, boutique: 9500, luxury: 18500 };
  const transportRates = { flight: 8500, train: 2600, bus: 1600, cab: 6500 };
  const mealRates = { none: 0, breakfast: 450, breakfast_dinner: 1100, all_meals: 1800 };

  const roomsNeeded = Math.max(1, Math.ceil(travellers / 2));
  const stayCost = hotelRates[hotelTier] * Math.max(1, days - 1) * roomsNeeded;
  const transportCost = transportRates[transportMode] * travellers * Math.max(1, selectedCities.length * 0.75);
  const mealCost = mealRates[mealPlan] * days * travellers;
  const activityCost =
    ACTIVITIES_CATALOG.filter((a) => activities.includes(a.name)).reduce((sum, a) => sum + a.cost, 0) * travellers;
  const builderTotal = Math.round(stayCost + transportCost + mealCost + activityCost);
  const builderPerPerson = Math.round(builderTotal / Math.max(1, travellers));
  const overBudget = builderTotal > targetBudget;

  // Budget calculator totals
  const calcRooms = Math.max(1, Math.ceil(calc.travellers / 2));
  const calcHotelPerPerson = Math.round((calc.hotelPerNightRoom * Math.max(1, calc.days - 1) * calcRooms) / Math.max(1, calc.travellers));
  const calcFoodPerPerson = calc.foodPerPersonDay * calc.days;
  const calcBreakdown = [
    { label: 'Transportation', value: Number(calc.transportPerPerson), color: 'bg-skybrand-500' },
    { label: 'Accommodation', value: calcHotelPerPerson, color: 'bg-navy-900' },
    { label: 'Food & Dining', value: calcFoodPerPerson, color: 'bg-amber-500' },
    { label: 'Sightseeing', value: Number(calc.sightseeingPerPerson), color: 'bg-emerald-500' },
    { label: 'Activities', value: Number(calc.activitiesPerPerson), color: 'bg-violet-500' },
    { label: 'Other / Buffer', value: Number(calc.otherPerPerson), color: 'bg-slate-400' },
  ];
  const calcPerPerson = calcBreakdown.reduce((s, b) => s + b.value, 0);
  const calcTotalGroup = calcPerPerson * Math.max(1, calc.travellers);

  const addCity = () => {
    if (cityToAdd && !selectedCities.includes(cityToAdd)) {
      setSelectedCities([...selectedCities, cityToAdd]);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-14 text-white">
        <div className="section-wrap">
          <h1 className="font-display text-4xl font-bold sm:text-5xl">
            Custom Trip Builder &amp; Budget Calculator
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-skybrand-100/90 sm:text-base">
            Assemble multi-city itineraries with transparent real-time pricing, or break down every rupee of your
            upcoming group trip.
          </p>
          <div className="mt-7 inline-flex rounded-full bg-white/10 p-1.5 backdrop-blur">
            <button
              type="button"
              onClick={() => switchTab('builder')}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                tab === 'builder' ? 'bg-white text-navy-900' : 'text-white hover:bg-white/10'
              }`}
            >
              <Wrench className="h-4 w-4" /> Custom Trip Builder
            </button>
            <button
              type="button"
              onClick={() => switchTab('budget')}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                tab === 'budget' ? 'bg-white text-navy-900' : 'text-white hover:bg-white/10'
              }`}
            >
              <Calculator className="h-4 w-4" /> Smart Budget Calculator
            </button>
          </div>
        </div>
      </div>

      <div className="section-wrap mt-10">
        {tab === 'builder' ? (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              {/* Multi-city */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                <h2 className="text-lg font-extrabold text-navy-900">1. Choose Destinations (Multi-City)</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedCities.map((c) => (
                    <span key={c} className="inline-flex items-center gap-2 rounded-full bg-skybrand-50 px-3.5 py-1.5 text-sm font-bold text-skybrand-800 ring-1 ring-skybrand-200">
                      {c}
                      {selectedCities.length > 1 && (
                        <button onClick={() => setSelectedCities(selectedCities.filter((x) => x !== c))}>
                          <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex gap-2">
                  <select value={cityToAdd} onChange={(e) => setCityToAdd(e.target.value)} className="input-field max-w-xs">
                    {destinations.map((d) => (
                      <option key={d.slug} value={d.name}>{d.name} ({d.region})</option>
                    ))}
                  </select>
                  <button type="button" onClick={addCity} className="btn-outline shrink-0">
                    <Plus className="h-4 w-4" /> Add City
                  </button>
                </div>
              </div>

              {/* Stay, Transport, Dates */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                <h2 className="text-lg font-extrabold text-navy-900">2. Travel Details &amp; Services</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="text-xs font-bold uppercase text-slate-500">Start Date</label>
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field mt-1" />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-slate-500">Days</label>
                    <input type="number" min={2} max={21} value={days} onChange={(e) => setDays(Math.max(2, Number(e.target.value) || 2))} className="input-field mt-1" />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-slate-500">Travellers</label>
                    <input type="number" min={1} max={30} value={travellers} onChange={(e) => setTravellers(Math.max(1, Number(e.target.value) || 1))} className="input-field mt-1" />
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="text-xs font-bold uppercase text-slate-500">Hotel Tier</label>
                    <select value={hotelTier} onChange={(e) => setHotelTier(e.target.value)} className="input-field mt-1">
                      <option value="budget">Budget / Homestay (₹2,200/nt)</option>
                      <option value="standard">3-4 Star Hotel (₹5,200/nt)</option>
                      <option value="boutique">Boutique Resort (₹9,500/nt)</option>
                      <option value="luxury">Luxury 5-Star (₹18,500/nt)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-slate-500">Transportation</label>
                    <select value={transportMode} onChange={(e) => setTransportMode(e.target.value)} className="input-field mt-1">
                      <option value="flight">Flights (est. ₹8,500+)</option>
                      <option value="train">Express Train (est. ₹2,600+)</option>
                      <option value="bus">AC Volvo Bus (est. ₹1,600+)</option>
                      <option value="cab">Private SUV (est. ₹6,500+)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-slate-500">Meal Plan</label>
                    <select value={mealPlan} onChange={(e) => setMealPlan(e.target.value)} className="input-field mt-1">
                      <option value="none">Room Only</option>
                      <option value="breakfast">Daily Breakfast</option>
                      <option value="breakfast_dinner">Breakfast &amp; Dinner</option>
                      <option value="all_meals">All Meals Included</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Activities */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                <h2 className="text-lg font-extrabold text-navy-900">3. Add or Remove Sightseeing Activities</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {ACTIVITIES_CATALOG.map((act) => {
                    const checked = activities.includes(act.name);
                    return (
                      <label
                        key={act.name}
                        className={`flex cursor-pointer items-center justify-between rounded-2xl border p-3.5 text-sm transition ${
                          checked ? 'border-skybrand-500 bg-skybrand-50' : 'border-slate-200 bg-white hover:border-skybrand-200'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setActivities((prev) =>
                                checked ? prev.filter((x) => x !== act.name) : [...prev, act.name]
                              )
                            }
                            className="accent-skybrand-600"
                          />
                          <span className="font-semibold text-navy-900">{act.name}</span>
                        </span>
                        <span className="text-xs font-bold text-skybrand-700">{formatINR(act.cost)}/p</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Live Builder Summary */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-elevated">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-400">Live Estimated Total</h3>
                <div className="mt-1 text-3xl font-extrabold text-navy-900">{formatINR(builderTotal)}</div>
                <p className="text-xs text-slate-500">{formatINR(builderPerPerson)} per person &middot; {roomsNeeded} room(s)</p>

                <div className="mt-4">
                  <label className="text-xs font-bold uppercase text-slate-500">Your Target Total Budget (INR)</label>
                  <input
                    type="number"
                    value={targetBudget}
                    onChange={(e) => setTargetBudget(Number(e.target.value) || 0)}
                    className="input-field mt-1"
                  />
                  <p className={`mt-1.5 text-xs font-bold ${overBudget ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {overBudget
                      ? `${formatINR(builderTotal - targetBudget)} above target budget`
                      : `${formatINR(targetBudget - builderTotal)} under your target budget`}
                  </p>
                </div>

                <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
                  <div className="flex justify-between"><span className="text-slate-600">Accommodation</span><span className="font-bold">{formatINR(stayCost)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-600">Transportation</span><span className="font-bold">{formatINR(Math.round(transportCost))}</span></div>
                  <div className="flex justify-between"><span className="text-slate-600">Meal Plan</span><span className="font-bold">{formatINR(mealCost)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-600">Activities</span><span className="font-bold">{formatINR(activityCost)}</span></div>
                </div>

                <Link
                  to={`/booking?destination=${encodeURIComponent(selectedCities.join(' + '))}&travellers=${travellers}&estimate=${builderPerPerson}&date=${startDate}&custom=true`}
                  className="btn-primary mt-5 w-full"
                >
                  Request Custom Quote
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <p className="mt-2.5 text-center text-[11px] text-slate-400">
                  All figures are estimated; final pricing is confirmed after availability check.
                </p>
              </div>
            </aside>
          </div>
        ) : (
          /* SMART BUDGET CALCULATOR */
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft lg:col-span-6">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-navy-900">
                <Wallet className="h-5 w-5 text-skybrand-600" /> Enter Trip Expenses
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {[
                  { key: 'travellers', label: 'Number of Travellers' },
                  { key: 'days', label: 'Trip Duration (Days)' },
                  { key: 'transportPerPerson', label: 'Transport / Person (INR)' },
                  { key: 'hotelPerNightRoom', label: 'Hotel / Room / Night (INR)' },
                  { key: 'foodPerPersonDay', label: 'Food / Person / Day (INR)' },
                  { key: 'sightseeingPerPerson', label: 'Sightseeing / Person (INR)' },
                  { key: 'activitiesPerPerson', label: 'Activities / Person (INR)' },
                  { key: 'otherPerPerson', label: 'Other & Buffer / Person (INR)' },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">{field.label}</label>
                    <input
                      type="number"
                      min={0}
                      value={calc[field.key]}
                      onChange={(e) => setCalc({ ...calc, [field.key]: Math.max(0, Number(e.target.value) || 0) })}
                      className="input-field mt-1"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6 lg:col-span-6">
              <div className="rounded-3xl bg-gradient-to-br from-navy-900 to-skybrand-700 p-6 text-white shadow-elevated sm:p-8">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-skybrand-200">Per-Person Estimate</span>
                    <div className="mt-1 text-3xl font-extrabold">{formatINR(calcPerPerson)}</div>
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-skybrand-200">Total Group ({calc.travellers})</span>
                    <div className="mt-1 text-3xl font-extrabold text-skybrand-300">{formatINR(calcTotalGroup)}</div>
                  </div>
                </div>

                {/* Stacked Bar */}
                <div className="mt-6 flex h-4 overflow-hidden rounded-full bg-white/15">
                  {calcBreakdown.map((b) => {
                    const pct = calcPerPerson > 0 ? (b.value / calcPerPerson) * 100 : 0;
                    return <div key={b.label} style={{ width: `${pct}%` }} className={b.color} title={`${b.label}: ${formatINR(b.value)}`} />;
                  })}
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
                  {calcBreakdown.map((b) => {
                    const pct = calcPerPerson > 0 ? Math.round((b.value / calcPerPerson) * 100) : 0;
                    return (
                      <div key={b.label} className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2">
                        <span className="flex items-center gap-2">
                          <span className={`h-2.5 w-2.5 rounded-full ${b.color}`} />
                          {b.label}
                        </span>
                        <span className="font-bold">{formatINR(b.value)} ({pct}%)</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-3xl border border-skybrand-200 bg-skybrand-50 p-6 text-sm text-skybrand-950">
                <h3 className="flex items-center gap-2 font-extrabold">
                  <Lightbulb className="h-5 w-5 text-amber-500" /> Budget-Friendly Alternatives
                </h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-relaxed">
                  <li>Travel Tuesday–Thursday to save an estimated 15–25% on domestic &amp; international airfares.</li>
                  <li>Splitting triple rooms or boutique villas for groups cuts lodging per head by roughly {formatINR(Math.round(calcHotelPerPerson * 0.25))}.</li>
                  <li>Booking pre-set combo sightseeing passes beats single-ticket gate rates.</li>
                  <li>Explore our <Link to="/packages" className="font-bold underline">All-Inclusive Packages</Link> to compare bundled savings.</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
