import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  ShieldCheck,
  BarChart3,
  MapPin,
  Package,
  Calendar,
  Users,
  Mail,
  Star,
  Activity,
  Trash2,
  UserCog,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';
import { formatINR, formatDate } from '../utils/format';
import { LoadingState } from '../components/LoadingState';

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'bookings', label: 'Bookings', icon: Calendar },
  { id: 'refunds', label: 'Refunds', icon: RotateCcw },
  { id: 'payment-settings', label: 'Payment Phone / UPI', icon: Wallet },
  { id: 'logs', label: 'API Health & Logs', icon: Activity },
  { id: 'users', label: 'Users', icon: UserCog },
  { id: 'destinations', label: 'Destinations', icon: MapPin },
  { id: 'packages', label: 'Packages', icon: Package },
  { id: 'groups', label: 'Groups', icon: Users },
  { id: 'enquiries', label: 'Support', icon: Mail },
  { id: 'reviews', label: 'Reviews', icon: Star },
];

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState('overview');
  const [bookingTypeFilter, setBookingTypeFilter] = useState('');
  const [overview, setOverview] = useState(null);
  const [items, setItems] = useState([]);
  const [integrations, setIntegrations] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [paySettings, setPaySettings] = useState({
    businessName: 'TravelWorld',
    paymentPhone: '',
    upiId: '',
    beneficiaryName: '',
    enableDirectUpi: false,
    paymentNote: '',
    refundPolicySummary: '',
  });

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadTab = async (targetTab, bType = bookingTypeFilter) => {
    setLoading(true);
    try {
      if (targetTab === 'overview') {
        const res = await apiFetch('/admin/overview');
        setOverview(res);
        setIntegrations(res.integrations);
      } else if (targetTab === 'logs') {
        const res = await apiFetch('/admin/logs');
        setItems(res.items || []);
        setIntegrations(res.integrations);
      } else if (targetTab === 'payment-settings') {
        const res = await apiFetch('/admin/payment-settings');
        if (res.settings) setPaySettings(res.settings);
      } else if (targetTab === 'refunds') {
        const res = await apiFetch('/admin/refunds');
        setItems(res.items || []);
      } else if (targetTab === 'bookings') {
        const qs = bType ? `?type=${encodeURIComponent(bType)}` : '';
        const res = await apiFetch(`/admin/bookings${qs}`);
        setItems(res.items || []);
      } else {
        const res = await apiFetch(`/admin/${targetTab}`);
        setItems(res.items || []);
      }
    } catch (err) {
      notify(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') loadTab(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, user]);

  if (authLoading) return <div className="pt-28"><LoadingState /></div>;
  if (!user) return <Navigate to="/login?next=/admin" replace />;
  if (user.role !== 'admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 pt-24">
        <div className="max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-soft">
          <ShieldCheck className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-3 text-2xl font-extrabold text-navy-900">Admin Access Required</h1>
          <p className="mt-2 text-sm text-slate-600">Administrator credentials are required to open this console.</p>
        </div>
      </div>
    );
  }

  const updateBooking = async (id, patch) => {
    const res = await apiFetch(`/admin/bookings/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
    setItems((prev) => prev.map((b) => (b._id === id ? res.item : b)));
    notify('Booking updated.');
  };

  const triggerRefund = async (id) => {
    try {
      const res = await apiFetch(`/admin/bookings/${id}/refund`, { method: 'POST', body: JSON.stringify({ reason: 'Admin refund' }) });
      if (!res.configured) {
        notify(res.message);
      } else {
        setItems((prev) => prev.map((b) => (b._id === id ? res.booking : b)));
        notify('Razorpay refund initiated!');
      }
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-navy-950 py-10 text-white">
        <div className="section-wrap">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-skybrand-500/20 px-3 py-1 text-xs font-bold text-skybrand-300">
                <ShieldCheck className="h-3.5 w-3.5" /> Protected Admin Console &middot; Zero Secret Exposure
              </span>
              <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Admin &amp; Operations Dashboard</h1>
            </div>
            {toast && <div className="rounded-full bg-emerald-500 px-4 py-2 text-xs font-bold text-white">{toast}</div>}
          </div>

          <div className="mt-6 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold ${
                    tab === t.id ? 'bg-skybrand-400 text-navy-950' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="section-wrap mt-8">
        {loading ? (
          <LoadingState label="Syncing live operations data..." />
        ) : tab === 'overview' && overview ? (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Verified Paid Revenue', value: formatINR(overview.stats.paidRevenueINR), sub: `Est. pipeline: ${formatINR(overview.stats.estimatedPipelineINR)}` },
                { label: 'Total Bookings', value: overview.stats.totalBookings, sub: `${overview.stats.confirmedBookings} confirmed • ${overview.stats.refundRequests} refunds` },
                { label: 'Registered Users', value: overview.stats.usersCount, sub: `${overview.stats.newEnquiries} open support tickets` },
                { label: 'Provider Error Logs', value: overview.stats.errorLogsCount, sub: 'Inspect under API Health & Logs' },
              ].map((s) => (
                <div key={s.label} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">{s.label}</div>
                  <div className="mt-2 text-3xl font-extrabold text-navy-900">{s.value}</div>
                  <div className="mt-1 text-xs font-semibold text-skybrand-600">{s.sub}</div>
                </div>
              ))}
            </div>

            {integrations && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
                <h2 className="text-lg font-extrabold text-navy-900">API Integration Health</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(integrations).map(([key, info]) => (
                    <div key={key} className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold uppercase text-slate-500">{key}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${info.configured ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                          {info.configured ? 'Connected' : info.status?.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="mt-1 font-bold text-navy-900">{info.provider}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
              <h2 className="text-lg font-extrabold text-navy-900">Bookings by Vertical</h2>
              <div className="mt-4 flex flex-wrap gap-3">
                {['package', 'flight', 'hotel', 'train', 'custom'].map((k) => (
                  <div key={k} className="rounded-2xl bg-skybrand-50 px-4 py-3 text-xs">
                    <span className="font-bold uppercase text-skybrand-700">{k}</span>
                    <div className="text-xl font-extrabold text-navy-900">{overview.stats.byType?.[k] || 0}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : tab === 'bookings' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {['', 'package', 'flight', 'hotel', 'train', 'custom'].map((t) => (
                <button
                  key={t || 'all'}
                  onClick={() => { setBookingTypeFilter(t); loadTab('bookings', t); }}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize ${bookingTypeFilter === t ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}
                >
                  {t || 'All Types'}
                </button>
              ))}
            </div>
            {items.map((b) => (
              <div key={b._id} className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 text-xs shadow-soft lg:flex-row lg:items-center">
                <div>
                  <div className="font-extrabold text-navy-900">{b.bookingRef} ({b.bookingType.toUpperCase()}) — {b.customerName}</div>
                  <div className="text-slate-500">{b.destination} &middot; {formatDate(b.travelDate)} &middot; Est. {formatINR(b.priceBreakdown?.totalINR)} &middot; Pay: <strong>{b.paymentStatus}</strong></div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <input
                      defaultValue={b.providerBookingRef || ''}
                      placeholder="External Provider Ref"
                      onBlur={(e) => updateBooking(b._id, { providerBookingRef: e.target.value })}
                      className="rounded-lg border border-slate-200 px-2.5 py-1"
                    />
                    <input
                      defaultValue={b.pnr || ''}
                      placeholder="PNR (Trains/Flights)"
                      onBlur={(e) => updateBooking(b._id, { pnr: e.target.value })}
                      className="rounded-lg border border-slate-200 px-2.5 py-1"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select value={b.status} onChange={(e) => updateBooking(b._id, { status: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold">
                    <option value="pending_review">Pending Review</option>
                    <option value="awaiting_payment">Awaiting Payment</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="cancellation_requested">Cancellation Req</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                  {b.paymentSignatureVerified && b.paymentStatus !== 'refunded' && (
                    <button onClick={() => triggerRefund(b._id)} className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-bold text-rose-700">
                      Issue Refund
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : tab === 'payment-settings' ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await apiFetch('/admin/payment-settings', { method: 'PUT', body: JSON.stringify(paySettings) });
              setPaySettings(res.settings);
              notify('Payment phone & UPI settings saved!');
            }}
            className="max-w-2xl space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8"
          >
            <h2 className="text-xl font-extrabold text-navy-900">Receive Payments (Personal Phone / UPI)</h2>
            <p className="text-xs text-slate-600">
              Add your own phone number, UPI ID, and account holder name to display manual Direct UPI payment
              instructions at checkout. Customers submit their UTR reference so you can verify payment manually before
              confirming their booking. (For automated verified payments, add Razorpay keys to <code>server/.env</code>.)
            </p>
            <label className="flex items-center gap-2.5 rounded-2xl bg-skybrand-50 p-3.5 text-sm font-bold text-navy-900">
              <input
                type="checkbox"
                checked={Boolean(paySettings.enableDirectUpi)}
                onChange={(e) => setPaySettings({ ...paySettings, enableDirectUpi: e.target.checked })}
                className="h-4 w-4 accent-skybrand-600"
              />
              Enable Direct UPI / Phone Payment Option at Checkout
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Personal / Business Phone</label>
                <input
                  value={paySettings.paymentPhone || ''}
                  onChange={(e) => setPaySettings({ ...paySettings, paymentPhone: e.target.value })}
                  placeholder="+91 98XXXXXXXX"
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">UPI ID (PhonePe / GPay / Paytm)</label>
                <input
                  value={paySettings.upiId || ''}
                  onChange={(e) => setPaySettings({ ...paySettings, upiId: e.target.value })}
                  placeholder="yourname@okaxis"
                  className="input-field mt-1"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Account Holder / Beneficiary Name</label>
              <input
                value={paySettings.beneficiaryName || ''}
                onChange={(e) => setPaySettings({ ...paySettings, beneficiaryName: e.target.value })}
                placeholder="Your full name"
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Checkout Payment Note</label>
              <textarea
                rows={2}
                value={paySettings.paymentNote || ''}
                onChange={(e) => setPaySettings({ ...paySettings, paymentNote: e.target.value })}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Refund Policy Summary (Shown on /refunds)</label>
              <textarea
                rows={3}
                value={paySettings.refundPolicySummary || ''}
                onChange={(e) => setPaySettings({ ...paySettings, refundPolicySummary: e.target.value })}
                className="input-field mt-1"
              />
            </div>
            <button type="submit" className="btn-primary">Save Payment Settings</button>
          </form>
        ) : tab === 'refunds' ? (
          <div className="space-y-3">
            {items.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
                No refund requests yet.
              </div>
            ) : (
              items.map((b) => (
                <div key={b._id} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 text-xs shadow-soft">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <strong className="text-sm text-navy-900">{b.bookingRef} — {b.customerName} ({b.email})</strong>
                      <div className="text-slate-500">
                        {b.packageName} &middot; Refund Amt: <strong>{formatINR(b.refund?.amountINR || b.priceBreakdown?.totalINR)}</strong>
                        {b.refund?.refundUpiOrPhone && ` • Customer UPI/Phone: ${b.refund.refundUpiOrPhone}`}
                      </div>
                      <p className="mt-1 text-slate-700"><strong>Reason:</strong> {b.refund?.reason || b.cancellation?.reason || '—'}</p>
                    </div>
                    <span className="rounded-full bg-amber-100 px-3 py-1 font-bold uppercase text-amber-800">
                      {b.refund?.status || 'requested'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <input
                      defaultValue={b.refund?.transactionRef || ''}
                      placeholder="Refund UTR / Txn Ref"
                      onBlur={(e) => {
                        if (e.target.value !== (b.refund?.transactionRef || '')) {
                          apiFetch(`/admin/refunds/${b._id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: b.refund?.status || 'processing', transactionRef: e.target.value }),
                          }).then((r) => {
                            setItems((p) => p.map((x) => (x._id === b._id ? r.item : x)));
                            notify('Refund reference saved.');
                          });
                        }
                      }}
                      className="rounded-xl border border-slate-200 px-3 py-1.5"
                    />
                    <select
                      value={b.refund?.status || 'requested'}
                      onChange={async (e) => {
                        const res = await apiFetch(`/admin/refunds/${b._id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        setItems((prev) => prev.map((x) => (x._id === b._id ? res.item : x)));
                        notify(`Refund marked ${e.target.value}`);
                      }}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold"
                    >
                      <option value="requested">Requested</option>
                      <option value="processing">Processing</option>
                      <option value="processed">Processed (Refunded)</option>
                      <option value="rejected">Rejected</option>
                    </select>
                    {b.paymentSignatureVerified && b.paymentStatus !== 'refunded' && (
                      <button onClick={() => triggerRefund(b._id)} className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 font-bold text-rose-700">
                        Razorpay API Refund
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : tab === 'logs' ? (
          <div className="space-y-2.5">
            {items.map((log) => (
              <div key={log._id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-sm">
                <div>
                  <span className={`mr-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${log.status === 'ok' ? 'bg-emerald-100 text-emerald-700' : log.status === 'error' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                    {log.status}
                  </span>
                  <strong className="uppercase text-skybrand-700">{log.service}</strong> &middot; <strong>{log.provider}</strong> ({log.action})
                  <p className="mt-1 text-slate-600">{log.message}</p>
                </div>
                <div className="text-right text-[11px] text-slate-400">
                  <div>{log.latencyMs} ms</div>
                  <div>{new Date(log.createdAt).toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        ) : tab === 'users' ? (
          <div className="space-y-2.5">
            {items.map((u) => (
              <div key={u._id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-sm">
                <div>
                  <strong className="text-sm text-navy-900">{u.name}</strong> ({u.email})
                  <div className="text-slate-500">{u.city || '—'} &middot; Verified: {u.emailVerified ? 'Yes' : 'No'}</div>
                </div>
                <select
                  value={u.role}
                  onChange={async (e) => {
                    const res = await apiFetch(`/admin/users/${u._id}`, { method: 'PATCH', body: JSON.stringify({ role: e.target.value }) });
                    setItems((prev) => prev.map((x) => (x._id === u._id ? res.item : x)));
                    notify('User role updated.');
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            ))}
          </div>
        ) : tab === 'enquiries' ? (
          <div className="space-y-3">
            {items.map((enq) => (
              <div key={enq._id} className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-sm sm:flex-row sm:items-center">
                <div>
                  <strong className="text-sm text-navy-900">{enq.name} ({enq.email}) — {enq.subject}</strong>
                  <p className="mt-1 text-slate-600">{enq.message}</p>
                </div>
                <select
                  value={enq.status}
                  onChange={async (e) => {
                    const res = await apiFetch(`/admin/enquiries/${enq._id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) });
                    setItems((prev) => prev.map((x) => (x._id === enq._id ? res.item : x)));
                    notify('Support ticket updated.');
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold"
                >
                  <option value="new">New</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            ))}
          </div>
        ) : tab === 'reviews' ? (
          <div className="space-y-3">
            {items.map((r) => (
              <div key={r._id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-sm">
                <div><strong>{r.authorName}</strong> ({r.rating}★) on <strong>{r.targetName}</strong> — {r.title}</div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      const next = r.status === 'published' ? 'hidden' : 'published';
                      const res = await apiFetch(`/admin/reviews/${r._id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
                      setItems((prev) => prev.map((x) => (x._id === r._id ? res.item : x)));
                    }}
                    className="btn-outline py-1 text-[11px]"
                  >
                    {r.status === 'published' ? 'Hide' : 'Publish'}
                  </button>
                  <button onClick={async () => { await apiFetch(`/admin/reviews/${r._id}`, { method: 'DELETE' }); setItems((p) => p.filter((x) => x._id !== r._id)); }} className="text-rose-500">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {items.map((item) => (
              <div key={item._id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-sm">
                <div>
                  <strong className="text-navy-900">{item.name || item.title}</strong>
                  <div className="text-slate-500">{item.country || item.destinationName || item.destination}</div>
                </div>
                <div className="font-bold text-skybrand-700">
                  {item.startingPriceINR ? formatINR(item.startingPriceINR) : item.pricePerPersonINR ? formatINR(item.pricePerPersonINR) : ''}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
