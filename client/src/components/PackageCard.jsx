import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Building2, CarFront, Star, CheckCircle2, ArrowRight } from 'lucide-react';
import { formatINR } from '../utils/format';

const CATEGORY_COLORS = {
  Family: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Friends: 'bg-amber-50 text-amber-700 ring-amber-200',
  Couple: 'bg-rose-50 text-rose-700 ring-rose-200',
  Solo: 'bg-violet-50 text-violet-700 ring-violet-200',
  Student: 'bg-skybrand-50 text-skybrand-700 ring-skybrand-200',
  Corporate: 'bg-slate-100 text-navy-900 ring-slate-300',
};

export default function PackageCard({ pkg, travellerCount = 2 }) {
  const totalGroup = (pkg.pricePerPersonINR || 0) * Math.max(1, travellerCount);
  const badgeStyle = CATEGORY_COLORS[pkg.groupCategory] || 'bg-skybrand-50 text-skybrand-700 ring-skybrand-200';

  return (
    <article className="card-premium group flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-200">
        <img
          src={pkg.image}
          alt={pkg.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950/70 via-transparent to-transparent" />
        <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${badgeStyle}`}>
            {pkg.groupCategory} Trip
          </span>
        </div>
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs font-semibold text-white">
          <span className="inline-flex items-center gap-1 rounded-full bg-navy-950/60 px-2.5 py-1 backdrop-blur">
            <Calendar className="h-3.5 w-3.5 text-skybrand-300" />
            {pkg.durationLabel}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-navy-950/60 px-2.5 py-1 backdrop-blur">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {pkg.rating?.toFixed(1) || '4.8'}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
          {pkg.destinationName}, {pkg.country}
        </div>
        <h3 className="mt-1 text-lg font-extrabold leading-snug text-navy-900">{pkg.name}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-slate-600">{pkg.summary}</p>

        <div className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-3.5 text-xs text-slate-600">
          <div className="flex items-start gap-2">
            <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-skybrand-600" />
            <span>
              <strong className="text-navy-900">{pkg.hotelInfo?.name}</strong> ({pkg.hotelInfo?.rating || 4}★)
            </span>
          </div>
          <div className="flex items-start gap-2">
            <CarFront className="mt-0.5 h-3.5 w-3.5 shrink-0 text-skybrand-600" />
            <span>{pkg.transportInfo?.mode}</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(pkg.inclusions || []).slice(0, 3).map((inc) => (
            <span key={inc} className="inline-flex items-center gap-1 rounded-full bg-skybrand-50 px-2.5 py-1 text-[11px] font-semibold text-skybrand-800">
              <CheckCircle2 className="h-3 w-3 text-skybrand-500" />
              {inc}
            </span>
          ))}
        </div>

        <div className="mt-auto border-t border-slate-100 pt-4 mt-5">
          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-navy-900">{formatINR(pkg.pricePerPersonINR)}</span>
                {pkg.originalPriceINR > pkg.pricePerPersonINR && (
                  <span className="text-xs text-slate-400 line-through">{formatINR(pkg.originalPriceINR)}</span>
                )}
              </div>
              <span className="block text-[11px] font-medium text-slate-500">
                per person (est.) &middot; Group ({travellerCount}): <strong className="text-navy-800">{formatINR(totalGroup)}</strong>
              </span>
            </div>
          </div>
          <div className="mt-3.5 flex gap-2">
            <Link to={`/packages/${pkg.slug}`} className="btn-outline flex-1 py-2 text-xs">
              View Breakdown
            </Link>
            <Link to={`/booking?package=${pkg.slug}&travellers=${travellerCount}`} className="btn-primary flex-1 py-2 text-xs">
              Book Now
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
