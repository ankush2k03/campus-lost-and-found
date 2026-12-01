import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, PackageCheck, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { formatRelativeDate } from '../utils/constants.js';

export function AdminDeskPage() {
  const [custodyItems, setCustodyItems] = useState([]);
  const [escalatedClaims, setEscalatedClaims] = useState([]);
  const [allOpenItems, setAllOpenItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [selectedItemId, setSelectedItemId] = useState('');
  const [custodyTagNumber, setCustodyTagNumber] = useState('');
  const [deskLocation, setDeskLocation] = useState('Main Gate Security Room A');

  const loadDeskData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [custodyRes, escalatedRes, feedRes] = await Promise.all([
        apiRequest('/admin/custody-items'),
        apiRequest('/admin/claims/escalated'),
        apiRequest('/items?status=open')
      ]);
      setCustodyItems(custodyRes.items || []);
      setEscalatedClaims(escalatedRes.claims || []);
      setAllOpenItems(feedRes.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDeskData();
  }, [loadDeskData]);

  const handleLogCustody = async (e) => {
    e.preventDefault();
    if (!selectedItemId) return;
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/admin/items/${selectedItemId}/custody`, {
        method: 'PATCH',
        body: {
          inCustody: true,
          custodyTagNumber,
          deskLocation
        }
      });
      setFeedback('Item logged into Security Desk custody.');
      setCustodyTagNumber('');
      setSelectedItemId('');
      await loadDeskData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Campus Security Desk Console</h1>
          <p className="text-sm text-slate-600">
            Manage physical custody intake, tag numbers, and escalated ownership disputes.
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      {/* Quick Custody Intake Form */}
      <form
        onSubmit={handleLogCustody}
        className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:grid-cols-4 md:items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Select Open Report
          </label>
          <select
            required
            value={selectedItemId}
            onChange={(e) => setSelectedItemId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Choose item...</option>
            {allOpenItems.map((i) => (
              <option key={i.id} value={i.id}>
                [{i.type.toUpperCase()}] {i.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Custody Tag Number
          </label>
          <input
            type="text"
            required
            value={custodyTagNumber}
            onChange={(e) => setCustodyTagNumber(e.target.value)}
            placeholder="SEC-2026-109"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Desk Location</label>
          <input
            type="text"
            required
            value={deskLocation}
            onChange={(e) => setDeskLocation(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Log Physical Custody
        </button>
      </form>

      {loading ? (
        <div className="mt-6 h-52 animate-pulse rounded-2xl bg-white" />
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {/* Physical Custody Items */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <PackageCheck className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">
                Items in Security Custody ({custodyItems.length})
              </h2>
            </div>

            {custodyItems.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No items currently in custody.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {custodyItems.map((item) => (
                  <Link
                    key={item.id}
                    to={`/items/${item.id}`}
                    className="block rounded-xl border border-slate-200 p-4 hover:border-indigo-300"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">{item.title}</span>
                      <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                        {item.securityCustody?.custodyTagNumber}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {item.securityCustody?.deskLocation} • Status: {item.status}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Escalated Disputes */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <h2 className="text-base font-bold text-slate-900">
                Escalated Claims Queue ({escalatedClaims.length})
              </h2>
            </div>

            {escalatedClaims.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No escalated claims right now.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {escalatedClaims.map((claim) => (
                  <Link
                    key={claim._id}
                    to={`/items/${claim.itemId?._id}`}
                    className="block rounded-xl border border-amber-200 bg-amber-50/50 p-4 hover:border-amber-300"
                  >
                    <p className="text-sm font-bold text-slate-900">
                      {claim.itemId?.title || 'Item'}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Claimant: {claim.claimantId?.name} ({claim.claimantId?.email}) •{' '}
                      {formatRelativeDate(claim.updatedAt)}
                    </p>
                    <p className="mt-1.5 text-xs text-amber-900">
                      <strong>Escalation Reason:</strong> {claim.escalatedReason}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
