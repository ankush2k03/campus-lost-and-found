import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Filter,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { ItemCard } from '../components/ItemCard.jsx';
import { CAMPUS_BUILDINGS, ITEM_CATEGORIES } from '../utils/constants.js';

export function FeedPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [building, setBuilding] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (type) params.set('type', type);
      if (category) params.set('category', category);
      if (building) params.set('building', building);
      if (status) params.set('status', status);
      if (q.trim()) params.set('q', q.trim());

      const data = await apiRequest(`/items?${params.toString()}`);
      setItems(data.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [type, category, building, status, q]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const lostCount = items.filter((i) => i.type === 'lost').length;
  const foundCount = items.filter((i) => i.type === 'found').length;
  const custodyCount = items.filter((i) => i.securityCustody?.inCustody).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-900 to-indigo-800 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              Evidence-Protected Campus Recovery
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Lost something on campus? Or found an item?
            </h1>
            <p className="mt-2 text-sm text-indigo-100/90">
              Browse verified reports across campus buildings. Sensitive serial numbers,
              identification marks, and purchase invoices remain hidden until ownership review.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/report?type=lost"
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-500"
            >
              <PlusCircle className="h-4 w-4" />
              Report Lost Item
            </Link>
            <Link
              to="/report?type=found"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm hover:bg-indigo-50"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Report Found Item
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-5 sm:max-w-lg">
          <div>
            <p className="text-xl font-bold">{lostCount}</p>
            <p className="text-xs text-indigo-200">Lost Reports</p>
          </div>
          <div>
            <p className="text-xl font-bold">{foundCount}</p>
            <p className="text-xs text-indigo-200">Found Reports</p>
          </div>
          <div>
            <p className="text-xl font-bold">{custodyCount}</p>
            <p className="text-xs text-indigo-200">At Security Desk</p>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {[
              { value: '', label: 'All' },
              { value: 'lost', label: 'Lost' },
              { value: 'found', label: 'Found' }
            ].map((tab) => (
              <button
                key={tab.value || 'all'}
                type="button"
                onClick={() => setType(tab.value)}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  type === tab.value
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search MacBook, AirPods, TI-84, cardholder..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 sm:hidden">
              <Filter className="h-3.5 w-3.5" /> Filters
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">All Categories</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">All Buildings</option>
              {CAMPUS_BUILDINGS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Active Statuses</option>
              <option value="open">Open</option>
              <option value="handed_to_security">At Security Desk</option>
              <option value="claim_pending">Claim Pending</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        </div>
      </section>

      {/* Results Grid */}
      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-800">
            No matching campus items found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing filters or report your lost/found item so auto-matching can watch for it.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
