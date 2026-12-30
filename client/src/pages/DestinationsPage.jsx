import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { apiFetch } from '../utils/api';
import DestinationCard from '../components/DestinationCard';
import { LoadingState, ErrorBanner, EmptyState } from '../components/LoadingState';

const CATEGORIES = ['All', 'Mountains', 'Beaches', 'Heritage', 'Adventure', 'Nature', 'City', 'Wellness', 'Luxury', 'Honeymoon'];

export default function DestinationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [region, setRegion] = useState(searchParams.get('region') || 'All');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDestinations = async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (region !== 'All') qs.set('region', region);
      if (category !== 'All') qs.set('category', category);
      if (maxPrice) qs.set('maxPrice', maxPrice);
      if (sort) qs.set('sort', sort);
      const data = await apiFetch(`/destinations?${qs.toString()}`);
      setDestinations(data.destinations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDestinations();
    const qs = new URLSearchParams();
    if (search.trim()) qs.set('search', search.trim());
    if (region !== 'All') qs.set('region', region);
    if (category !== 'All') qs.set('category', category);
    setSearchParams(qs, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [region, category, sort, maxPrice]);

  const resetFilters = () => {
    setSearch('');
    setRegion('All');
    setCategory('All');
    setMaxPrice('');
    setSort('featured');
    setTimeout(loadDestinations, 0);
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-14 text-white">
        <div className="section-wrap">
          <span className="inline-flex rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-skybrand-200">
            Explore India &amp; Worldwide
          </span>
          <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Destinations</h1>
          <p className="mt-2 max-w-2xl text-sm text-skybrand-100/90 sm:text-base">
            Discover snow valleys, serene islands, heritage capitals, and coastal retreats with estimated starting prices
            and curated local insights.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="section-wrap -mt-7">
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-elevated sm:p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadDestinations();
            }}
            className="grid gap-3 md:grid-cols-12"
          >
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search destination or country..."
                className="input-field pl-10"
              />
            </div>

            <select value={region} onChange={(e) => setRegion(e.target.value)} className="input-field md:col-span-2">
              <option value="All">All Regions</option>
              <option value="India">India</option>
              <option value="International">International</option>
            </select>

            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field md:col-span-2">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>

            <select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="input-field md:col-span-2">
              <option value="">Any Budget</option>
              <option value="15000">Under ₹15,000</option>
              <option value="30000">Under ₹30,000</option>
              <option value="60000">Under ₹60,000</option>
              <option value="120000">Under ₹1,20,000</option>
            </select>

            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field md:col-span-2">
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="name">Name A–Z</option>
            </select>
          </form>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
            <div className="flex items-center gap-2 text-slate-500">
              <SlidersHorizontal className="h-3.5 w-3.5 text-skybrand-500" />
              <span>
                Showing <strong className="text-navy-900">{destinations.length}</strong> destinations
              </span>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-semibold text-skybrand-600 hover:text-navy-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </button>
          </div>
        </div>

        <div className="mt-10">
          {loading ? (
            <LoadingState />
          ) : error ? (
            <ErrorBanner message={error} onRetry={loadDestinations} />
          ) : destinations.length === 0 ? (
            <EmptyState
              action={
                <button onClick={resetFilters} className="btn-primary">
                  Show All Destinations
                </button>
              }
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {destinations.map((dest) => (
                <DestinationCard key={dest._id} destination={dest} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
