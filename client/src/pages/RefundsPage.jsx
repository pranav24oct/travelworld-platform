import React, { useEffect, useState } from 'react';
import { RotateCcw, Search, ShieldCheck, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { formatINR, formatDate } from '../utils/format';
import { useAuth } from '../context/AuthContext';

export default function RefundsPage() {
  const { user } = useAuth();
  const [policy, setPolicy] = useState('');
  const [reqForm, setReqForm] = useState({
    bookingRef: '',
    email: user?.email || '',
    reason: '',
    refundUpiOrPhone: '',
    amountINR: '',
  });
  const [reqStatus, setReqStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [trackRef, setTrackRef] = useState('');
  const [trackEmail, setTrackEmail] = useState(user?.email || '');
  const [tracked, setTracked] = useState(null);
  const [trackErr, setTrackErr] = useState('');

  useEffect(() => {
    apiFetch('/bookings/payment-settings')
      .then((res) => setPolicy(res.settings?.refundPolicySummary || ''))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.email) {
      setReqForm((p) => ({ ...p, email: p.email || user.email }));
      setTrackEmail((e) => e || user.email);
    }
  }, [user]);

  const handleRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setReqStatus(null);
    try {
      const res = await apiFetch(`/bookings/${encodeURIComponent(reqForm.bookingRef.trim())}/refund-request`, {
        method: 'POST',
        body: JSON.stringify({
          email: reqForm.email,
          reason: reqForm.reason,
          refundUpiOrPhone: reqForm.refundUpiOrPhone,
          amountINR: reqForm.amountINR ? Number(reqForm.amountINR) : undefined,
        }),
      });
      setReqStatus({ ok: true, text: res.message, booking: res.booking });
      setReqForm({ bookingRef: '', email: user?.email || '', reason: '', refundUpiOrPhone: '', amountINR: '' });
    } catch (err) {
      setReqStatus({ ok: false, text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    setTrackErr('');
    setTracked(null);
    try {
      const res = await apiFetch(
        `/bookings/refunds/track/${encodeURIComponent(trackRef.trim())}?email=${encodeURIComponent(trackEmail.trim())}`
      );
      setTracked(res.booking);
    } catch (err) {
      setTrackErr(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-14 text-white">
        <div className="section-wrap">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-skybrand-200">
            <RotateCcw className="h-3.5 w-3.5" />
            Transparent Cancellations &amp; Refunds
          </span>
          <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Refunds &amp; Support</h1>
          <p className="mt-2 max-w-2xl text-sm text-skybrand-100/90">
            Submit a refund request, share your preferred UPI ID or phone number for refund transfer, and track
            real-time approval status directly from our database.
          </p>
        </div>
      </div>

      <div className="section-wrap mt-10 space-y-8">
        {/* Policy Card */}
        <div className="flex flex-col gap-4 rounded-3xl border border-skybrand-200 bg-skybrand-50 p-6 sm:flex-row sm:items-center">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-skybrand-600 shadow-sm">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-navy-900">Refund Policy</h2>
            <p className="mt-1 text-sm text-skybrand-950/90">
              {policy ||
                'Cancellations requested 7+ days before travel are eligible for review toward a full refund (less any non-refundable supplier fees). Processed refunds typically reflect within 5–7 business days.'}
            </p>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Request Form */}
          <form onSubmit={handleRequest} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8 lg:col-span-7">
            <h2 className="text-xl font-extrabold text-navy-900">Request a Refund</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Booking Reference *</label>
                <input
                  required
                  value={reqForm.bookingRef}
                  onChange={(e) => setReqForm({ ...reqForm, bookingRef: e.target.value.toUpperCase() })}
                  placeholder="TW-2026-AB12CD"
                  className="input-field mt-1 uppercase"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Booking Email *</label>
                <input
                  required
                  type="email"
                  value={reqForm.email}
                  onChange={(e) => setReqForm({ ...reqForm, email: e.target.value })}
                  placeholder="you@example.com"
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Refund UPI ID / Phone Number</label>
                <input
                  value={reqForm.refundUpiOrPhone}
                  onChange={(e) => setReqForm({ ...reqForm, refundUpiOrPhone: e.target.value })}
                  placeholder="yourname@upi or +91 ..."
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Requested Amount (INR, optional)</label>
                <input
                  type="number"
                  min={1}
                  value={reqForm.amountINR}
                  onChange={(e) => setReqForm({ ...reqForm, amountINR: e.target.value })}
                  placeholder="Leave blank for full booking total"
                  className="input-field mt-1"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Reason for Refund *</label>
              <textarea
                required
                rows={3}
                value={reqForm.reason}
                onChange={(e) => setReqForm({ ...reqForm, reason: e.target.value })}
                placeholder="Tell us why you are cancelling or requesting a refund..."
                className="input-field mt-1"
              />
            </div>

            {reqStatus && (
              <div
                className={`flex items-start gap-2 rounded-2xl p-4 text-xs font-semibold ${
                  reqStatus.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'
                }`}
              >
                {reqStatus.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                <span>{reqStatus.text}</span>
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-primary">
              <RotateCcw className="h-4 w-4" />
              {submitting ? 'Submitting...' : 'Submit Refund Request'}
            </button>
          </form>

          {/* Refund Status Tracker */}
          <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8 lg:col-span-5">
            <h2 className="text-xl font-extrabold text-navy-900">Track Refund Status</h2>
            <form onSubmit={handleTrack} className="space-y-3">
              <input
                required
                value={trackRef}
                onChange={(e) => setTrackRef(e.target.value.toUpperCase())}
                placeholder="Booking Reference"
                className="input-field uppercase"
              />
              <input
                required
                type="email"
                value={trackEmail}
                onChange={(e) => setTrackEmail(e.target.value)}
                placeholder="Booking Email"
                className="input-field"
              />
              {trackErr && <p className="text-xs font-semibold text-rose-600">{trackErr}</p>}
              <button type="submit" className="btn-navy w-full">
                <Search className="h-4 w-4" /> Track Refund
              </button>
            </form>

            {tracked && (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <strong className="text-sm text-navy-900">{tracked.bookingRef}</strong>
                  <span className="rounded-full bg-skybrand-100 px-2.5 py-0.5 font-bold uppercase text-skybrand-800">
                    Refund: {tracked.refund?.status || 'none'}
                  </span>
                </div>
                <p className="text-slate-600">{tracked.packageName} ({tracked.destination})</p>
                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-2">
                  <div><span className="text-slate-400">Booking:</span> <strong className="block capitalize">{tracked.status?.replace(/_/g, ' ')}</strong></div>
                  <div><span className="text-slate-400">Refund Amount:</span> <strong className="block">{formatINR(tracked.refund?.amountINR || 0)}</strong></div>
                </div>
                {tracked.refund?.transactionRef && (
                  <p className="rounded-lg bg-emerald-50 p-2 font-bold text-emerald-800">
                    Refund UTR / Ref: {tracked.refund.transactionRef}
                  </p>
                )}
                {tracked.refund?.adminNote && (
                  <p className="text-slate-600"><strong>Admin Note:</strong> {tracked.refund.adminNote}</p>
                )}
                <div className="flex items-center gap-1 text-[11px] text-slate-400">
                  <Clock className="h-3.5 w-3.5" /> Updated: {formatDate(tracked.updatedAt)}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
