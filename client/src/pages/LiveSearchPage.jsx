import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Plane,
  Building2,
  TrainFront,
  Search,
  ShieldAlert,
  Clock,
  ExternalLink,
  RefreshCw,
  Plus,
  Trash2,
  Heart,
  CheckCircle2,
  Globe2,
  AlertTriangle,
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const CABINS = [
  { value: 'ECONOMY', label: 'Economy' },
  { value: 'PREMIUM_ECONOMY', label: 'Premium Economy' },
  { value: 'BUSINESS', label: 'Business' },
  { value: 'FIRST', label: 'First Class' },
];

const TRAIN_CLASSES = ['SL', '3A', '2A', '1A', 'CC', 'EC', '2S'];
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD'];

export default function LiveSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const initialTab = ['flights', 'trains', 'hotels'].includes(searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'flights';

  const [tab, setTab] = useState(initialTab);
  const [currency, setCurrency] = useState('INR');
  const [fxInfo, setFxInfo] = useState(null);
  const [integrations, setIntegrations] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  // Flight state
  const [flightForm, setFlightForm] = useState({
    tripType: 'one_way',
    origin: 'DEL',
    destination: 'BOM',
    departureDate: '2027-03-15',
    returnDate: '2027-03-20',
    adults: 1,
    children: 0,
    infants: 0,
    travelClass: 'ECONOMY',
  });
  const [segments, setSegments] = useState([
    { origin: 'DEL', destination: 'BOM', date: '2027-03-15' },
    { origin: 'BOM', destination: 'GOI', date: '2027-03-18' },
  ]);
  const [flightFilter, setFlightFilter] = useState({ maxPrice: '', airline: '', stops: 'any' });
  const [flightRes, setFlightRes] = useState(null);

  // Train state
  const [trainForm, setTrainForm] = useState({
    fromStation: 'NDLS',
    toStation: 'CSMT',
    journeyDate: '2027-03-15',
    travelClass: '3A',
  });
  const [trainRes, setTrainRes] = useState(null);
  const [pnr, setPnr] = useState('');
  const [pnrRes, setPnrRes] = useState(null);

  // Hotel state
  const [hotelForm, setHotelForm] = useState({
    destination: searchParams.get('destination') || '',
    cityCode: 'DEL',
    checkIn: '2027-03-15',
    checkOut: '2027-03-18',
    rooms: 1,
    adults: 2,
  });
  const [hotelRes, setHotelRes] = useState(null);

  useEffect(() => {
    apiFetch('/live/integrations/status')
      .then((res) => setIntegrations(res.integrations))
      .catch(() => {});
    apiFetch('/live/currency/rates?base=INR')
      .then((res) => setFxInfo(res))
      .catch(() => {});
  }, []);

  const switchTab = (next) => {
    setTab(next);
    setActionMsg('');
    setSearchParams({ tab: next }, { replace: true });
  };

  const formatMoney = (amount, baseCurr = currency) => {
    const val = Number(amount) || 0;
    try {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: baseCurr,
        maximumFractionDigits: 0,
      }).format(val);
    } catch {
      return `${baseCurr} ${val.toLocaleString()}`;
    }
  };

  const runFlightSearch = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setActionMsg('');
    try {
      const res = await apiFetch('/live/flights/search', {
        method: 'POST',
        body: JSON.stringify({
          ...flightForm,
          currencyCode: currency,
          segments: flightForm.tripType === 'multi_city' ? segments : [],
        }),
      });
      setFlightRes(res);
    } catch (err) {
      setActionMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const runTrainSearch = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setActionMsg('');
    try {
      const qs = new URLSearchParams(trainForm).toString();
      const res = await apiFetch(`/live/trains/search?${qs}`);
      setTrainRes(res);
    } catch (err) {
      setActionMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const runPnrCheck = async (e) => {
    e.preventDefault();
    setActionMsg('');
    setPnrRes(null);
    try {
      const res = await apiFetch(`/live/trains/pnr/${encodeURIComponent(pnr.trim())}`);
      setPnrRes(res);
    } catch (err) {
      setActionMsg(err.message);
    }
  };

  const runHotelSearch = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setActionMsg('');
    try {
      const qs = new URLSearchParams({ ...hotelForm, currency }).toString();
      const res = await apiFetch(`/live/hotels/search?${qs}`);
      setHotelRes(res);
    } catch (err) {
      setActionMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const saveFavFlight = async (f) => {
    if (!user) {
      setActionMsg('Please sign in to save favourite flights.');
      return;
    }
    await apiFetch('/auth/favourites/flights', {
      method: 'POST',
      body: JSON.stringify({
        flightKey: `${f.carrierCode}-${f.originAirport}-${f.destinationAirport}-${f.departureTime}`,
        origin: f.originAirport,
        destination: f.destinationAirport,
        airline: f.airlineName,
        provider: 'Amadeus',
      }),
    });
    setActionMsg(`Saved ${f.airlineName} route to your favourite flights.`);
  };

  const saveFavHotel = async (h) => {
    if (!user) {
      setActionMsg('Please sign in to save favourite hotels.');
      return;
    }
    await apiFetch('/auth/favourites/hotels', {
      method: 'POST',
      body: JSON.stringify({ hotelId: h.hotelId, name: h.name, city: h.cityCode, provider: h.provider }),
    });
    setActionMsg(`Saved ${h.name} to your favourite hotels.`);
  };

  const filteredFlights = (flightRes?.results || []).filter((f) => {
    if (flightFilter.maxPrice && f.totalPrice > Number(flightFilter.maxPrice)) return false;
    if (flightFilter.airline && !f.airlineName.toLowerCase().includes(flightFilter.airline.toLowerCase())) return false;
    if (flightFilter.stops === 'nonstop' && f.stops > 0) return false;
    if (flightFilter.stops === '1stop' && f.stops > 1) return false;
    return true;
  });

  const renderProviderNotice = (res, icon) => {
    if (!res || res.configured) return null;
    const Icon = icon;
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50/90 p-6 text-amber-950 shadow-soft sm:p-8">
        <div className="flex flex-wrap items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Icon className="h-6 w-6" />
          </span>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-amber-200/80 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
                {res.status?.replace(/_/g, ' ')}
              </span>
              <span className="text-xs font-bold text-amber-800">{res.provider}</span>
            </div>
            <h3 className="mt-2 text-lg font-extrabold text-navy-900">Live Inventory Not Connected Yet</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-amber-900/90">{res.message || res.disclaimer}</p>

            {res.requiredEnvVars?.length > 0 && (
              <div className="mt-4 rounded-2xl bg-white/80 p-4 text-xs">
                <div className="font-bold text-navy-900">Required backend environment variables (<code>server/.env</code>):</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {res.requiredEnvVars.map((envVar) => (
                    <code key={envVar} className="rounded-lg bg-navy-900 px-2.5 py-1 font-bold text-skybrand-200">
                      {envVar}
                    </code>
                  ))}
                </div>
              </div>
            )}

            {res.optionalProviders?.length > 0 && (
              <div className="mt-3 text-xs text-amber-900">
                <strong>Supported commercial hotel alternatives:</strong>{' '}
                {res.optionalProviders.map((p, idx) => (
                  <span key={p.name}>
                    {idx > 0 && ' • '}
                    <a href={p.docs} target="_blank" rel="noreferrer" className="font-bold underline hover:text-skybrand-700">
                      {p.name}
                    </a>
                  </span>
                ))}
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              {(res.setupUrl || res.officialRedirectUrl) && (
                <a
                  href={res.officialRedirectUrl || res.setupUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-navy py-2.5 text-xs"
                >
                  {res.officialRedirectUrl ? 'Book on Official IRCTC Portal' : `Register at ${res.provider.split(' ')[0]}`}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {res.officialPnrUrl && (
                <a href={res.officialPnrUrl} target="_blank" rel="noreferrer" className="btn-outline py-2.5 text-xs">
                  Official Indian Railways PNR
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <Link to="/packages" className="btn-outline py-2.5 text-xs">
                Browse Curated Planning Guides
              </Link>
            </div>

            <div className="mt-4 flex items-center gap-1.5 text-[11px] font-medium text-amber-800/80">
              <Clock className="h-3.5 w-3.5" />
              Checked at: {new Date(res.lastCheckedAt).toLocaleString()}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      {/* Banner */}
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-14 text-white">
        <div className="section-wrap">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-skybrand-200">
                <ShieldAlert className="h-3.5 w-3.5" />
                Real-Time Provider Adapters &middot; Zero Fake Availability
              </span>
              <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">
                Flights, Trains &amp; Hotels
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-skybrand-100/90">
                Server-side adapters for Amadeus Self-Service (Flights &amp; Hotels) and authorized Indian Railway
                partners (official IRCTC handoff). No dummy listings or simulated availability are ever shown.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 backdrop-blur">
              <Globe2 className="h-4 w-4 text-skybrand-300" />
              <label className="text-xs font-semibold text-skybrand-100">Currency:</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="rounded-lg bg-navy-900 px-2.5 py-1 text-xs font-bold text-white focus:outline-none"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-2">
            {[
              { id: 'flights', label: 'Real-Time Flights', icon: Plane },
              { id: 'trains', label: 'Indian Trains & PNR', icon: TrainFront },
              { id: 'hotels', label: 'Live Hotels', icon: Building2 },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => switchTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                    tab === t.id ? 'bg-skybrand-400 text-navy-950 shadow-soft' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="section-wrap mt-8 space-y-6">
        {/* Global Disclaimer */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-skybrand-200 bg-skybrand-50 px-4 py-3 text-xs font-medium text-skybrand-900">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-skybrand-600" />
            Prices and availability are subject to change until booking confirmation.
          </span>
          {fxInfo?.isLive && currency !== 'INR' && fxInfo.rates?.[currency] && (
            <span className="font-bold text-skybrand-700">
              Live ECB Rate ({fxInfo.date}): 1 INR = {fxInfo.rates[currency]} {currency}
            </span>
          )}
        </div>

        {/* Provider Health Strip */}
        {integrations && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {['flights', 'hotels', 'trains', 'payments'].map((key) => {
              const info = integrations[key];
              if (!info) return null;
              return (
                <div key={key} className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase tracking-wider text-slate-400">{key}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        info.configured ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {info.configured ? 'Connected' : 'Setup Needed'}
                    </span>
                  </div>
                  <div className="mt-1 truncate font-bold text-navy-900">{info.provider}</div>
                </div>
              );
            })}
          </div>
        )}

        {actionMsg && (
          <div className="rounded-2xl border border-skybrand-200 bg-white px-4 py-3 text-xs font-semibold text-navy-900 shadow-sm">
            {actionMsg}
          </div>
        )}

        {/* ================= FLIGHTS TAB ================= */}
        {tab === 'flights' && (
          <div className="space-y-6">
            <form onSubmit={runFlightSearch} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-elevated">
              <div className="flex flex-wrap gap-2">
                {[
                  { k: 'one_way', l: 'One-Way' },
                  { k: 'round_trip', l: 'Round-Trip' },
                  { k: 'multi_city', l: 'Multi-City' },
                ].map((tt) => (
                  <button
                    key={tt.k}
                    type="button"
                    onClick={() => setFlightForm({ ...flightForm, tripType: tt.k })}
                    className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                      flightForm.tripType === tt.k ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-skybrand-50'
                    }`}
                  >
                    {tt.l}
                  </button>
                ))}
              </div>

              {flightForm.tripType === 'multi_city' ? (
                <div className="space-y-2.5">
                  {segments.map((seg, i) => (
                    <div key={i} className="grid gap-2 sm:grid-cols-4">
                      <input
                        placeholder="From IATA (DEL)"
                        value={seg.origin}
                        onChange={(e) => {
                          const next = [...segments];
                          next[i].origin = e.target.value.toUpperCase();
                          setSegments(next);
                        }}
                        className="input-field py-2.5 uppercase"
                      />
                      <input
                        placeholder="To IATA (BOM)"
                        value={seg.destination}
                        onChange={(e) => {
                          const next = [...segments];
                          next[i].destination = e.target.value.toUpperCase();
                          setSegments(next);
                        }}
                        className="input-field py-2.5 uppercase"
                      />
                      <input
                        type="date"
                        value={seg.date}
                        onChange={(e) => {
                          const next = [...segments];
                          next[i].date = e.target.value;
                          setSegments(next);
                        }}
                        className="input-field py-2.5"
                      />
                      {segments.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setSegments(segments.filter((_, idx) => idx !== i))}
                          className="btn-outline py-2 text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" /> Remove
                        </button>
                      )}
                    </div>
                  ))}
                  {segments.length < 5 && (
                    <button
                      type="button"
                      onClick={() => setSegments([...segments, { origin: '', destination: '', date: '2027-03-22' }])}
                      className="btn-outline py-1.5 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Flight Leg
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-4">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-400">From (IATA)</label>
                    <input required maxLength={3} value={flightForm.origin} onChange={(e) => setFlightForm({ ...flightForm, origin: e.target.value.toUpperCase() })} className="input-field mt-1 uppercase" placeholder="DEL" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-400">To (IATA)</label>
                    <input required maxLength={3} value={flightForm.destination} onChange={(e) => setFlightForm({ ...flightForm, destination: e.target.value.toUpperCase() })} className="input-field mt-1 uppercase" placeholder="BOM" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-400">Departure</label>
                    <input required type="date" value={flightForm.departureDate} onChange={(e) => setFlightForm({ ...flightForm, departureDate: e.target.value })} className="input-field mt-1" />
                  </div>
                  {flightForm.tripType === 'round_trip' && (
                    <div>
                      <label className="text-[11px] font-bold uppercase text-slate-400">Return</label>
                      <input required type="date" value={flightForm.returnDate} onChange={(e) => setFlightForm({ ...flightForm, returnDate: e.target.value })} className="input-field mt-1" />
                    </div>
                  )}
                </div>
              )}

              <div className="grid gap-3 md:grid-cols-5">
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-400">Adults</label>
                  <input type="number" min={1} max={9} value={flightForm.adults} onChange={(e) => setFlightForm({ ...flightForm, adults: Number(e.target.value) || 1 })} className="input-field mt-1 py-2.5" />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-400">Children</label>
                  <input type="number" min={0} max={8} value={flightForm.children} onChange={(e) => setFlightForm({ ...flightForm, children: Number(e.target.value) || 0 })} className="input-field mt-1 py-2.5" />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-400">Infants</label>
                  <input type="number" min={0} max={4} value={flightForm.infants} onChange={(e) => setFlightForm({ ...flightForm, infants: Number(e.target.value) || 0 })} className="input-field mt-1 py-2.5" />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-400">Cabin Class</label>
                  <select value={flightForm.travelClass} onChange={(e) => setFlightForm({ ...flightForm, travelClass: e.target.value })} className="input-field mt-1 py-2.5">
                    {CABINS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
                <div className="flex items-end">
                  <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                    <Search className="h-4 w-4" />
                    {loading ? 'Searching...' : 'Search Flights'}
                  </button>
                </div>
              </div>
            </form>

            {flightRes && !flightRes.configured && renderProviderNotice(flightRes, Plane)}

            {flightRes?.configured && (
              <div className="space-y-4">
                <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
                  <input placeholder="Filter by airline" value={flightFilter.airline} onChange={(e) => setFlightFilter({ ...flightFilter, airline: e.target.value })} className="input-field py-2 text-xs" />
                  <input type="number" placeholder={`Max price (${currency})`} value={flightFilter.maxPrice} onChange={(e) => setFlightFilter({ ...flightFilter, maxPrice: e.target.value })} className="input-field py-2 text-xs" />
                  <select value={flightFilter.stops} onChange={(e) => setFlightFilter({ ...flightFilter, stops: e.target.value })} className="input-field py-2 text-xs">
                    <option value="any">Any Stops</option>
                    <option value="nonstop">Non-stop Only</option>
                    <option value="1stop">Up to 1 Stop</option>
                  </select>
                </div>

                {filteredFlights.length === 0 ? (
                  <div className="rounded-3xl bg-white p-10 text-center text-sm text-slate-500">
                    No live flights matched your search/filters.
                  </div>
                ) : (
                  filteredFlights.map((f) => (
                    <div key={f.id} className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-soft sm:flex-row sm:items-center">
                      <div className="flex items-center gap-4">
                        {f.airlineLogoUrl && (
                          <img src={f.airlineLogoUrl} alt={f.airlineName} className="h-8 w-20 object-contain" />
                        )}
                        <div>
                          <div className="text-xs font-bold text-skybrand-600">
                            {f.airlineName} ({f.carrierCode}) &middot; {f.cabin}
                          </div>
                          <div className="text-lg font-extrabold text-navy-900">
                            {f.originAirport} &rarr; {f.destinationAirport}
                          </div>
                          <div className="text-xs text-slate-500">
                            {f.duration} &middot; {f.stops === 0 ? 'Non-stop' : `${f.stops} stop(s)`} &middot; Baggage: {f.baggageAllowance}
                            {f.numberOfBookableSeats ? ` • ${f.numberOfBookableSeats} seats left` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="text-right">
                          <div className="text-xl font-extrabold text-navy-900">{formatMoney(f.totalPrice, f.currency)}</div>
                          <div className="text-[11px] font-semibold text-emerald-700">Live Offer &middot; {f.refundable ? 'Refundable' : 'Check fare rules'}</div>
                        </div>
                        <button onClick={() => saveFavFlight(f)} className="rounded-full border border-slate-200 p-2.5 hover:bg-rose-50" title="Save flight">
                          <Heart className="h-4 w-4 text-rose-500" />
                        </button>
                        <Link
                          to={`/booking?type=flight&destination=${encodeURIComponent(f.destinationAirport)}&origin=${encodeURIComponent(f.originAirport)}&date=${flightForm.departureDate}&travellers=${flightForm.adults + flightForm.children}&estimate=${Math.round(f.totalPrice / Math.max(1, flightForm.adults + flightForm.children))}`}
                          className="btn-primary py-2 text-xs"
                        >
                          Select Flight
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= TRAINS TAB (INDIA) ================= */}
        {tab === 'trains' && (
          <div className="space-y-6">
            <form onSubmit={runTrainSearch} className="grid gap-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-elevated md:grid-cols-5">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-400">From Station</label>
                <input required value={trainForm.fromStation} onChange={(e) => setTrainForm({ ...trainForm, fromStation: e.target.value.toUpperCase() })} className="input-field mt-1 uppercase" placeholder="NDLS" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-400">To Station</label>
                <input required value={trainForm.toStation} onChange={(e) => setTrainForm({ ...trainForm, toStation: e.target.value.toUpperCase() })} className="input-field mt-1 uppercase" placeholder="CSMT" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-400">Journey Date</label>
                <input required type="date" value={trainForm.journeyDate} onChange={(e) => setTrainForm({ ...trainForm, journeyDate: e.target.value })} className="input-field mt-1" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-400">Class</label>
                <select value={trainForm.travelClass} onChange={(e) => setTrainForm({ ...trainForm, travelClass: e.target.value })} className="input-field mt-1">
                  {TRAIN_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="flex items-end">
                <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                  <Search className="h-4 w-4" /> Search Trains
                </button>
              </div>
            </form>

            {trainRes && !trainRes.configured && renderProviderNotice(trainRes, TrainFront)}

            {/* PNR Status Tracker */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
              <h2 className="text-lg font-extrabold text-navy-900">Indian Railways PNR Status Tracker</h2>
              <p className="mt-1 text-xs text-slate-500">
                Enter your 10-digit PNR. When an authorized railway partner API is not connected, you can jump
                directly to the official Indian Railways PNR portal.
              </p>
              <form onSubmit={runPnrCheck} className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  required
                  maxLength={10}
                  value={pnr}
                  onChange={(e) => setPnr(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 10-digit PNR number"
                  className="input-field max-w-xs"
                />
                <button type="submit" className="btn-navy">
                  <RefreshCw className="h-4 w-4" /> Check PNR
                </button>
                <a
                  href="https://www.indianrail.gov.in/enquiry/PNR/PnrEnquiry.html"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline"
                >
                  Official PNR Portal <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </form>
              {pnrRes && (
                <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-xs text-amber-900">
                  {pnrRes.message || JSON.stringify(pnrRes.data)}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= HOTELS TAB ================= */}
        {tab === 'hotels' && (
          <div className="space-y-6">
            <form onSubmit={runHotelSearch} className="grid gap-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-elevated md:grid-cols-6">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-400">City / IATA Code</label>
                <input required value={hotelForm.cityCode} onChange={(e) => setHotelForm({ ...hotelForm, cityCode: e.target.value.toUpperCase() })} className="input-field mt-1 uppercase" placeholder="DEL, PAR, DXB" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-400">Destination Name</label>
                <input value={hotelForm.destination} onChange={(e) => setHotelForm({ ...hotelForm, destination: e.target.value })} className="input-field mt-1" placeholder="Optional" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-400">Check-In</label>
                <input required type="date" value={hotelForm.checkIn} onChange={(e) => setHotelForm({ ...hotelForm, checkIn: e.target.value })} className="input-field mt-1" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-400">Check-Out</label>
                <input required type="date" value={hotelForm.checkOut} onChange={(e) => setHotelForm({ ...hotelForm, checkOut: e.target.value })} className="input-field mt-1" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-400">Rooms</label>
                  <input type="number" min={1} max={9} value={hotelForm.rooms} onChange={(e) => setHotelForm({ ...hotelForm, rooms: Number(e.target.value) || 1 })} className="input-field mt-1 px-2" />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-slate-400">Guests</label>
                  <input type="number" min={1} max={18} value={hotelForm.adults} onChange={(e) => setHotelForm({ ...hotelForm, adults: Number(e.target.value) || 1 })} className="input-field mt-1 px-2" />
                </div>
              </div>
              <div className="flex items-end">
                <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                  <Search className="h-4 w-4" /> Search
                </button>
              </div>
            </form>

            {hotelRes && !hotelRes.configured && renderProviderNotice(hotelRes, Building2)}

            {hotelRes?.configured && (
              <div className="grid gap-5 md:grid-cols-2">
                {(hotelRes.results || []).map((h) => (
                  <div key={h.hotelId} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold text-skybrand-600">{h.cityCode} &middot; {h.provider}</span>
                        <h3 className="text-lg font-extrabold text-navy-900">{h.name}</h3>
                        <p className="mt-1 text-xs text-slate-500">{h.roomCategory} &middot; {h.boardType.replace(/_/g, ' ')}</p>
                      </div>
                      <button onClick={() => saveFavHotel(h)} className="rounded-full border border-slate-200 p-2 hover:bg-rose-50">
                        <Heart className="h-4 w-4 text-rose-500" />
                      </button>
                    </div>
                    <p className="mt-3 text-xs text-slate-600">{h.cancellationPolicy}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Live Availability Confirmed
                        </span>
                        <div className="text-xl font-extrabold text-navy-900">{formatMoney(h.totalPrice, h.currency)}</div>
                      </div>
                      <Link
                        to={`/booking?type=hotel&destination=${encodeURIComponent(h.cityCode)}&date=${h.checkIn}&travellers=${hotelForm.adults}&estimate=${Math.round(h.totalPrice / Math.max(1, hotelForm.adults))}`}
                        className="btn-primary py-2 text-xs"
                      >
                        Reserve Room
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
