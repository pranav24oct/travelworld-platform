import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, MapPin, Star, Clock, ArrowRight } from 'lucide-react';
import { formatINR } from '../utils/format';
import { useAuth } from '../context/AuthContext';

export default function DestinationCard({ destination }) {
  const { isInWishlist, toggleWishlist } = useAuth();
  const navigate = useNavigate();
  const saved = isInWishlist(destination._id);

  const handleHeart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await toggleWishlist(destination._id);
    if (res?.requiresAuth) {
      navigate('/login?next=' + encodeURIComponent(window.location.pathname));
    }
  };

  return (
    <article className="card-premium group flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[16/11] overflow-hidden bg-slate-200">
        <img
          src={destination.image}
          alt={`${destination.name}, ${destination.country}`}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950/75 via-navy-950/15 to-transparent" />

        <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-navy-900 shadow-sm backdrop-blur">
            {destination.region}
          </span>
          <span className="rounded-full bg-skybrand-500/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            {destination.category}
          </span>
        </div>

        <button
          type="button"
          onClick={handleHeart}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-navy-900 shadow-sm backdrop-blur transition hover:scale-110"
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-rose-500 text-rose-500' : 'text-navy-700'}`} />
        </button>

        <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between text-white">
          <div>
            <h3 className="text-xl font-extrabold leading-tight tracking-tight">{destination.name}</h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-skybrand-100">
              <MapPin className="h-3.5 w-3.5" />
              {destination.country}
            </p>
          </div>
          <div className="inline-flex items-center gap-1 rounded-full bg-navy-950/60 px-2.5 py-1 text-xs font-bold backdrop-blur">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {destination.rating?.toFixed(1) || '4.7'}
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">{destination.description}</p>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1">
            <Clock className="h-3.5 w-3.5 text-skybrand-500" />
            {destination.recommendedDuration}
          </span>
          <span className="truncate rounded-full bg-skybrand-50 px-2.5 py-1 text-skybrand-700">
            Best: {destination.bestSeason?.split('(')[0].trim()}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 mt-5">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Est. Starting From
            </span>
            <span className="text-lg font-extrabold text-navy-900">{formatINR(destination.startingPriceINR)}</span>
          </div>
          <Link
            to={`/destinations/${destination.slug}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-skybrand-600"
          >
            View Details
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
