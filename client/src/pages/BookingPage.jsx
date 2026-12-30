import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, ShieldAlert, Search, CreditCard, Calendar, ArrowRight, FileText, ExternalLink } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { formatINR, formatDate } from '../utils/format';
import { useAuth } from '../context/AuthContext';

function makeIdempotencyKey() {
  return `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [packages, setPackages] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [mode, setMode] = useState('book');

  const preType = searchParams.get('type') || (searchParams.get('package') ? 'package' : 'custom');
  const prePkg = searchParams.get('package') || '';
  const preOrigin = searchParams.get('origin') || '';
  const preDest = searchParams.get('destination') || '';
  const preTravellers = Number(searchParams.get('travellers')) || 2;
  const preDate = searchParams.get('date') || '';
  const preEstimate = Number(searchParams.get('estimate')) || 0;
  const preAddons = (searchParams.get('addons') || '').split('|').filter(Boolean);

  const [idempotencyKey, setIdempotencyKey] = useState(makeIdempotencyKey);
  const [form, setForm] = useState({
    bookingType: preType,
    customerName: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    origin: preOrigin,
    destination: preDest,
    travelDate: preDate || '2027-03-15',
    travellers: preTravellers,
    packageSlug: prePkg,
    specialRequirements: '',
  });
  const [selectedAddons, setSelectedAddons] = useState(preAddons);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [savedBooking, setSavedBooking] = useState(null);
  const [paymentState, setPaymentState] = useState(null);
  const [merchantPay, setMerchantPay] = useState(null);
  const [utrInput, setUtrInput] = useState('');
  const [utrMsg, setUtrMsg] = useState('');

  const [trackRef, setTrackRef] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [trackedBooking, setTrackedBooking] = useState(null);
  const [trackError, setTrackError] = useState('');

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name || '',
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    Promise.all([apiFetch('/packages'), apiFetch('/destinations'), apiFetch('/bookings/payment-settings')])
      .then(([pRes, dRes, mRes]) => {
        setPackages(pRes.packages || []);
        setDestinations(dRes.destinations || []);
        setMerchantPay(mRes.settings || null);
        if (prePkg) {
          const match = (pRes.packages || []).find((p) => p.slug === prePkg);
          if (match) setForm((prev) => ({ ...prev, destination: prev.destination || match.destinationName }));
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activePackage = packages.find((p) => p.slug === form.packageSlug);
  const perPerson = activePackage
    ? activePackage.pricePerPersonINR
    : preEstimate > 0
      ? preEstimate
      : destinations.find((d) => d.name.toLowerCase() === form.destination.toLowerCase())?.startingPriceINR || 15000;

  const addonsTotal = activePackage
    ? (activePackage.optionalServices || [])
        .filter((o) => selectedAddons.includes(o.name))
        .reduce((s, o) => s + o.priceINR, 0)
    : 0;
  const subtotal = perPerson * Math.max(1, form.travellers) + addonsTotal;
  const estTaxes = Math.round(subtotal * 0.05);
  const estTotal = subtotal + estTaxes;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.customerName.trim() || !form.email.trim() || !form.phone.trim() || !form.destination.trim() || !form.travelDate) {
      setError('Please complete all required fields.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          idempotencyKey,
          packageName: activePackage?.name || `${form.destination} ${form.bookingType.toUpperCase()} Request`,
          bookingType: activePackage ? 'package' : form.bookingType,
          selectedOptionalServices: selectedAddons,
          estimatedPerPersonINR: perPerson,
        }),
      });
      setSavedBooking(res.booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRazorpayCheckout = async () => {
    if (!savedBooking) return;
    setError('');
    setPaymentState(null);
    try {
      const res = await apiFetch(`/bookings/${savedBooking.bookingRef}/payment-order`, { method: 'POST' });
      if (!res.configured) {
        setPaymentState({ status: 'credentials_required', info: res.order });
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError('Could not load Razorpay Checkout script.');
        return;
      }

      const options = {
        key: res.order.keyId,
        amount: res.order.amountSubunit,
        currency: res.order.currency,
        name: 'TravelWorld',
        description: `${savedBooking.packageName} (${savedBooking.bookingRef})`,
        order_id: res.order.orderId,
        prefill: {
          name: savedBooking.customerName,
          email: savedBooking.email,
          contact: savedBooking.phone,
        },
        handler: async (response) => {
          try {
            const verify = await apiFetch(`/bookings/${savedBooking.bookingRef}/verify-payment`, {
              method: 'POST',
              body: JSON.stringify({
                orderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature,
              }),
            });
            setSavedBooking(verify.booking);
            setPaymentState({ status: 'verified', paymentId: response.razorpay_payment_id });
          } catch (vErr) {
            setError(vErr.message);
          }
        },
        theme: { color: '#0EA5E9' },
      };
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    setTrackError('');
    setTrackedBooking(null);
    try {
      const res = await apiFetch(`/bookings/track/${encodeURIComponent(trackRef.trim())}?email=${encodeURIComponent(trackEmail.trim())}`);
      setTrackedBooking(res.booking);
    } catch (err) {
      setTrackError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-14 text-white">
        <div className="section-wrap">
          <h1 className="font-display text-4xl font-bold sm:text-5xl">Booking &amp; Secure Checkout</h1>
          <p className="mt-2 max-w-2xl text-sm text-skybrand-100/90">
            Idempotent MongoDB bookings with real Razorpay server-side order creation and HMAC signature verification.
            No fake payments or unverified confirmations.
          </p>
          <div className="mt-6 inline-flex rounded-full bg-white/10 p-1.5 backdrop-blur">
            <button onClick={() => setMode('book')} className={`rounded-full px-5 py-2 text-sm font-bold ${mode === 'book' ? 'bg-white text-navy-900' : 'text-white'}`}>
              New Booking
            </button>
            <button onClick={() => setMode('track')} className={`rounded-full px-5 py-2 text-sm font-bold ${mode === 'track' ? 'bg-white text-navy-900' : 'text-white'}`}>
              Track Booking
            </button>
          </div>
        </div>
      </div>

      <div className="section-wrap mt-10">
        {mode === 'track' ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 shadow-soft">
            <h2 className="text-xl font-extrabold text-navy-900">Track Your Reservation</h2>
            <form onSubmit={handleTrack} className="mt-5 space-y-4">
              <input required placeholder="Booking Reference (e.g., TW-2026-AB12CD)" value={trackRef} onChange={(e) => setTrackRef(e.target.value)} className="input-field" />
              <input required type="email" placeholder="Booking Email" value={trackEmail} onChange={(e) => setTrackEmail(e.target.value)} className="input-field" />
              {trackError && <p className="text-xs font-semibold text-rose-600">{trackError}</p>}
              <button type="submit" className="btn-primary w-full"><Search className="h-4 w-4" /> Lookup Booking</button>
            </form>
            {trackedBooking && (
              <div className="mt-6 rounded-2xl border border-skybrand-200 bg-skybrand-50 p-5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-navy-900">{trackedBooking.bookingRef}</span>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-bold capitalize text-skybrand-700">{trackedBooking.status.replace(/_/g, ' ')}</span>
                </div>
                <p className="mt-2 font-semibold">{trackedBooking.packageName}</p>
                <p className="text-xs text-slate-600">{trackedBooking.destination} &middot; {formatDate(trackedBooking.travelDate)} &middot; Payment: <strong className="uppercase">{trackedBooking.paymentStatus}</strong></p>
                {trackedBooking.pnr && <p className="mt-1 text-xs font-bold text-navy-900">PNR: {trackedBooking.pnr}</p>}
                {trackedBooking.providerBookingRef && <p className="mt-1 text-xs font-bold text-emerald-700">Provider Ref: {trackedBooking.providerBookingRef}</p>}
                <Link to={`/bookings/${trackedBooking.bookingRef}/invoice?email=${encodeURIComponent(trackedBooking.email)}`} className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-skybrand-700 hover:underline">
                  <FileText className="h-3.5 w-3.5" /> View / Print Invoice
                </Link>
              </div>
            )}
          </div>
        ) : savedBooking ? (
          <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 shadow-elevated">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-skybrand-100 text-skybrand-600">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">Saved in Database</span>
                <h2 className="text-2xl font-extrabold text-navy-900">Booking Request Recorded</h2>
              </div>
            </div>

            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Status: {savedBooking.status.replace(/_/g, ' ').toUpperCase()}.</strong> Ref:{' '}
                <strong>{savedBooking.bookingRef}</strong>. Prices and availability are subject to change until
                booking confirmation. No payment has been charged unless verified via Razorpay below.
              </span>
            </div>

            <div className="mt-5 grid gap-3 rounded-2xl bg-slate-50 p-5 text-sm sm:grid-cols-2">
              <div><span className="text-slate-500">Invoice #:</span> <strong className="block">{savedBooking.invoiceNumber || savedBooking.bookingRef}</strong></div>
              <div><span className="text-slate-500">Destination:</span> <strong className="block">{savedBooking.destination}</strong></div>
              <div><span className="text-slate-500">Date:</span> <strong className="block">{formatDate(savedBooking.travelDate)}</strong></div>
              <div><span className="text-slate-500">Total ({savedBooking.priceBreakdown?.isEstimate ? 'Est.' : 'Verified'}):</span> <strong className="block text-skybrand-700">{formatINR(savedBooking.priceBreakdown?.totalINR)}</strong></div>
            </div>

            <div className="mt-6 rounded-2xl border border-slate-200 p-5">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-navy-900">
                <CreditCard className="h-4 w-4 text-skybrand-600" /> Secure Checkout (Razorpay — UPI, Cards, Net Banking)
              </h3>
              <p className="mt-1 text-xs text-slate-500">Orders are created &amp; verified exclusively on the backend. Card numbers never touch our server.</p>

              {!paymentState && (
                <button onClick={handleRazorpayCheckout} className="btn-navy mt-4">
                  Pay {formatINR(savedBooking.priceBreakdown?.totalINR)} via Razorpay
                </button>
              )}

              {paymentState?.status === 'credentials_required' && (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  <div className="font-bold">Razorpay API Keys Not Configured</div>
                  <p className="mt-1">{paymentState.info.message}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {paymentState.info.requiredEnvVars?.map((v) => (
                      <code key={v} className="rounded bg-navy-900 px-2 py-0.5 text-skybrand-200">{v}</code>
                    ))}
                  </div>
                  <a href={paymentState.info.setupUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 font-bold underline">
                    Set up Razorpay Test Keys <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}

              {paymentState?.status === 'verified' && (
                <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
                  Payment verified securely on server! Payment ID: <strong>{paymentState.paymentId}</strong>
                </div>
              )}
              {error && <p className="mt-2 text-xs font-semibold text-rose-600">{error}</p>}
            </div>

            {merchantPay?.enableDirectUpi && (
              <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
                <h3 className="text-sm font-extrabold text-emerald-950">Direct UPI / Phone Payment (Manual Verification)</h3>
                <div className="mt-2 grid gap-2 text-xs text-emerald-950 sm:grid-cols-3">
                  {merchantPay.beneficiaryName && <div><span className="text-emerald-700">Name:</span> <strong className="block">{merchantPay.beneficiaryName}</strong></div>}
                  {merchantPay.paymentPhone && <div><span className="text-emerald-700">Phone / GPay / PhonePe:</span> <strong className="block">{merchantPay.paymentPhone}</strong></div>}
                  {merchantPay.upiId && <div><span className="text-emerald-700">UPI ID:</span> <strong className="block">{merchantPay.upiId}</strong></div>}
                </div>
                <p className="mt-2 text-[11px] text-emerald-900">{merchantPay.paymentNote}</p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setUtrMsg('');
                    try {
                      const r = await apiFetch(`/bookings/${savedBooking.bookingRef}/submit-upi-utr`, {
                        method: 'POST',
                        body: JSON.stringify({ utr: utrInput, email: savedBooking.email }),
                      });
                      setSavedBooking(r.booking);
                      setUtrMsg(r.message);
                      setUtrInput('');
                    } catch (err) {
                      setUtrMsg(err.message);
                    }
                  }}
                  className="mt-3 flex flex-col gap-2 sm:flex-row"
                >
                  <input
                    required
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value)}
                    placeholder="Enter 12-digit UPI UTR / Txn Ref"
                    className="input-field py-2 text-xs"
                  />
                  <button type="submit" className="btn-navy shrink-0 py-2 text-xs">
                    Submit UTR
                  </button>
                </form>
                {utrMsg && <p className="mt-2 text-xs font-bold text-emerald-800">{utrMsg}</p>}
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <Link to={`/bookings/${savedBooking.bookingRef}/invoice?email=${encodeURIComponent(savedBooking.email)}`} className="btn-outline">
                <FileText className="h-4 w-4" /> View / Print Invoice
              </Link>
              <Link to="/refunds" className="btn-outline">
                Refund Policy
              </Link>
              <button onClick={() => { setSavedBooking(null); setPaymentState(null); setIdempotencyKey(makeIdempotencyKey()); }} className="btn-outline">
                New Request
              </button>
              <Link to={user ? '/dashboard' : '/'} className="btn-primary">
                {user ? 'My Dashboard' : 'Home'} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8 lg:col-span-8">
              <h2 className="text-xl font-extrabold text-navy-900">Traveler &amp; Reservation Details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="input-field" placeholder="Full Name *" />
                <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" placeholder="Email Address *" />
                <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" placeholder="Phone Number *" />
                <input required list="tw-dest-list" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} className="input-field" placeholder="Destination *" />
                <datalist id="tw-dest-list">
                  {destinations.map((d) => <option key={d.slug} value={d.name} />)}
                </datalist>
                <input required type="date" value={form.travelDate} onChange={(e) => setForm({ ...form, travelDate: e.target.value })} className="input-field" />
                <input required type="number" min={1} max={100} value={form.travellers} onChange={(e) => setForm({ ...form, travellers: Math.max(1, Number(e.target.value) || 1) })} className="input-field" />
              </div>

              <select
                value={form.packageSlug}
                onChange={(e) => {
                  const slug = e.target.value;
                  const match = packages.find((p) => p.slug === slug);
                  setForm({ ...form, packageSlug: slug, destination: match ? match.destinationName : form.destination });
                  setSelectedAddons([]);
                }}
                className="input-field"
              >
                <option value="">Direct / Custom Request ({form.bookingType.toUpperCase()})</option>
                {packages.map((p) => (
                  <option key={p.slug} value={p.slug}>{p.name} — {formatINR(p.pricePerPersonINR)}/p ({p.groupCategory})</option>
                ))}
              </select>

              <textarea rows={3} value={form.specialRequirements} onChange={(e) => setForm({ ...form, specialRequirements: e.target.value })} placeholder="Special requirements (dietary, accessibility, room/berth preferences)..." className="input-field" />
              {error && <p className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">{error}</p>}
              <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5 sm:w-auto sm:px-10">
                <Calendar className="h-4 w-4" />
                {submitting ? 'Saving...' : 'Save Booking Request'}
              </button>
            </form>

            <aside className="lg:col-span-4">
              <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-elevated">
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase text-amber-700">Estimated Price Breakdown</span>
                <h3 className="mt-3 text-lg font-extrabold text-navy-900">{activePackage ? activePackage.name : (form.destination || 'Booking Request')}</h3>
                <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
                  <div className="flex justify-between"><span className="text-slate-600">Rate / person</span><span className="font-bold">{formatINR(perPerson)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-600">Travellers</span><span className="font-bold">× {form.travellers}</span></div>
                  {addonsTotal > 0 && <div className="flex justify-between"><span className="text-slate-600">Add-ons</span><span className="font-bold">{formatINR(addonsTotal)}</span></div>}
                  <div className="flex justify-between"><span className="text-slate-600">Est. GST &amp; fees (5%)</span><span className="font-bold">{formatINR(estTaxes)}</span></div>
                  <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold text-navy-900">
                    <span>Est. Total</span><span className="text-skybrand-600">{formatINR(estTotal)}</span>
                  </div>
                </div>
                <p className="mt-4 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500">
                  Prices and availability are subject to change until booking confirmation.
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
