import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { Printer, ArrowLeft, Globe2, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { formatINR, formatDate } from '../utils/format';
import { LoadingState, ErrorBanner } from '../components/LoadingState';

export default function InvoicePage() {
  const { ref } = useParams();
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') || '';
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const qs = email ? `?email=${encodeURIComponent(email)}` : '';
    apiFetch(`/bookings/${encodeURIComponent(ref)}/invoice${qs}`)
      .then((res) => setInvoice(res.invoice))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [ref, email]);

  if (loading) return <div className="pt-28"><LoadingState label="Preparing booking document..." /></div>;
  if (error || !invoice) return <div className="section-wrap pt-28 pb-20"><ErrorBanner message={error} /></div>;

  const b = invoice.booking;

  return (
    <div className="min-h-screen bg-slate-100 pt-24 pb-20">
      <div className="section-wrap max-w-3xl">
        <div className="mb-4 flex items-center justify-between no-print">
          <Link to="/dashboard" className="btn-outline py-2 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
          </Link>
          <button onClick={() => window.print()} className="btn-primary py-2 text-xs">
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </button>
        </div>

        <article className="rounded-3xl border border-slate-200 bg-white p-8 shadow-elevated sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-skybrand-500 to-navy-900 text-white">
                <Globe2 className="h-6 w-6" />
              </span>
              <div>
                <h1 className="text-2xl font-extrabold text-navy-900">TravelWorld</h1>
                <p className="text-xs text-slate-500">{invoice.company.address}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Invoice / Summary</div>
              <div className="text-lg font-extrabold text-navy-900">{invoice.invoiceNumber}</div>
              <div className="text-xs text-slate-500">Issued: {formatDate(invoice.issuedAt)}</div>
            </div>
          </div>

          <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <div className="text-xs font-bold uppercase text-slate-400">Billed To</div>
              <div className="mt-1 font-bold text-navy-900">{b.customerName}</div>
              <div className="text-xs text-slate-600">{b.email}</div>
              <div className="text-xs text-slate-600">{b.phone}</div>
            </div>
            <div className="sm:text-right">
              <div className="text-xs font-bold uppercase text-slate-400">Booking Details</div>
              <div className="mt-1 font-bold text-skybrand-700">{b.bookingRef}</div>
              <div className="text-xs text-slate-600">Status: <strong className="uppercase">{b.status.replace(/_/g, ' ')}</strong></div>
              <div className="text-xs text-slate-600">Payment: <strong className="uppercase">{b.paymentStatus}</strong></div>
              {b.providerBookingRef && <div className="text-xs font-bold text-emerald-700">Provider Ref: {b.providerBookingRef}</div>}
              {b.pnr && <div className="text-xs font-bold text-navy-900">PNR: {b.pnr}</div>}
            </div>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-3">
                    <div className="font-bold text-navy-900">{b.packageName}</div>
                    <div className="text-xs text-slate-500">{b.destination} &middot; Travel Date: {formatDate(b.travelDate)}</div>
                  </td>
                  <td className="px-4 py-3">{b.travellers}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatINR(b.priceBreakdown?.perPersonINR * b.travellers)}</td>
                </tr>
                {b.priceBreakdown?.optionalAddonsINR > 0 && (
                  <tr>
                    <td className="px-4 py-3 text-slate-700">Optional Add-ons</td>
                    <td className="px-4 py-3">—</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatINR(b.priceBreakdown.optionalAddonsINR)}</td>
                  </tr>
                )}
                <tr>
                  <td className="px-4 py-3 text-slate-700">Taxes &amp; Service Fees</td>
                  <td className="px-4 py-3">—</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatINR(b.priceBreakdown?.taxesAndFeesINR)}</td>
                </tr>
                <tr className="bg-skybrand-50 font-extrabold text-navy-900">
                  <td className="px-4 py-3" colSpan={2}>Total ({b.priceBreakdown?.isEstimate ? 'Estimated' : 'Verified'})</td>
                  <td className="px-4 py-3 text-right text-skybrand-700">{formatINR(b.priceBreakdown?.totalINR)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex items-start gap-2.5 rounded-2xl bg-slate-50 p-4 text-xs text-slate-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-skybrand-600" />
            <span>{invoice.notice}</span>
          </div>
        </article>
      </div>
    </div>
  );
}
