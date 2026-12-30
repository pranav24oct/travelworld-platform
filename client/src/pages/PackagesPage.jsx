import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Users, RotateCcw } from 'lucide-react';
import { apiFetch } from '../utils/api';
import PackageCard from '../components/PackageCard';
import { LoadingState, ErrorBanner, EmptyState } from '../components/LoadingState';

const GROUP_TABS = ['All', 'Family', 'Couple', 'Friends', 'Solo', 'Business', 'Corporate', 'Adventure', 'Weekend', 'Religious', 'Student'];

export default function PackagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [groupCategory, setGroupCategory] = useState(searchParams.get('category') || 'All');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxDuration, setMaxDuration] = useState('');
  const [sort, setSort] = useState('featured');
  const [travellers, setTravellers] = useState(2);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (groupCategory !== 'All') qs.set('groupCategory', groupCategory);
      if (search.trim()) qs.set('search', search.trim());
      if (maxPrice) qs.set('maxPrice', maxPrice);
      if (maxDuration) qs.set('maxDuration', maxDuration);
      if (sort) qs.set('sort', sort);
      const data = await apiFetch(`/packages?${qs.toString()}`);
      setPackages(data.packages || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const qs = new URLSearchParams();
    if (groupCategory !== 'All') qs.set('category', groupCategory);
    setSearchParams(qs, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupCategory, maxPrice, maxDuration, sort]);

  const reset = () => {
    setGroupCategory('All');
    setSearch('');
    setMaxPrice('');
    setMaxDuration('');
    setSort('featured');
    setTravellers(2);
    setTimeout(load, 0);
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-800 py-14 text-white">
        <div className="section-wrap">
          <span className="inline-flex rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-skybrand-200">
            All-Inclusive &middot; Transparent Breakdown
          </span>
          <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Travel Packages</h1>
          <p className="mt-2 max-w-2xl text-sm text-skybrand-100/90 sm:text-base">
            Filter complete packages by group style, destination, budget, and duration. Adjust traveller count to
            preview estimated total group cost immediately.
          </p>

          {/* Group Category Tabs */}
          <div className="mt-7 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {GROUP_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setGroupCategory(tab)}
                className={`whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-bold transition ${
                  groupCategory === tab
                    ? 'bg-skybrand-400 text-navy-950 shadow-soft'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {tab === 'All' ? 'All Packages' : `${tab} Trips`}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="section-wrap -mt-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-elevated sm:p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              load();
            }}
            className="grid gap-3 md:grid-cols-12"
          >
            <div className="relative md:col-span-3">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search package or destination..."
                className="input-field pl-10"
              />
            </div>

            <select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="input-field md:col-span-2">
              <option value="">Any Budget / Person</option>
              <option value="15000">Under ₹15,000</option>
              <option value="30000">Under ₹30,000</option>
              <option value="60000">Under ₹60,000</option>
              <option value="150000">Under ₹1,50,000</option>
            </select>

            <select value={maxDuration} onChange={(e) => setMaxDuration(e.target.value)} className="input-field md:col-span-2">
              <option value="">Any Duration</option>
              <option value="4">Up to 4 Days</option>
              <option value="6">Up to 6 Days</option>
              <option value="10">Up to 10 Days</option>
            </select>

            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field md:col-span-2">
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="duration_asc">Shortest First</option>
              <option value="rating">Top Rated</option>
            </select>

            <div className="flex items-center gap-2 rounded-2xl border border-skybrand-200 bg-skybrand-50 px-3 md:col-span-3">
              <Users className="h-4 w-4 shrink-0 text-skybrand-600" />
              <label className="text-xs font-bold text-navy-800 whitespace-nowrap">Travellers:</label>
              <input
                type="number"
                min={1}
                max={50}
                value={travellers}
                onChange={(e) => setTravellers(Math.max(1, Number(e.target.value) || 1))}
                className="w-full bg-transparent py-2.5 text-sm font-extrabold text-navy-900 focus:outline-none"
              />
            </div>
          </form>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
            <span className="text-slate-500">
              Showing <strong className="text-navy-900">{packages.length}</strong> all-inclusive packages (prices are estimated).
            </span>
            <button onClick={reset} className="inline-flex items-center gap-1 font-semibold text-skybrand-600 hover:text-navy-900">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>

        <div className="mt-10">
          {loading ? (
            <LoadingState label="Loading travel packages..." />
          ) : error ? (
            <ErrorBanner message={error} onRetry={load} />
          ) : packages.length === 0 ? (
            <EmptyState
              title="No matching packages"
              action={<button onClick={reset} className="btn-primary">Show All Packages</button>}
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => (
                <PackageCard key={pkg._id} pkg={pkg} travellerCount={travellers} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
