import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, FolderKanban, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import {
  CLAIM_STATUS_META,
  formatRelativeDate,
  STATUS_META
} from '../utils/constants.js';

export function DashboardPage() {
  const [tab, setTab] = useState('claims'); // 'claims' | 'items'
  const [myClaims, setMyClaims] = useState([]);
  const [myItems, setMyItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [claimsRes, itemsRes] = await Promise.all([
        apiRequest('/claims/me'),
        apiRequest('/items?mine=true')
      ]);
      setMyClaims(claimsRes.claims || []);
      setMyItems(itemsRes.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const confirmHandover = async (claimId) => {
    try {
      await apiRequest(`/claims/${claimId}/confirm-handover`, { method: 'POST' });
      await loadActivity();
    } catch (err) {
      setError(err.message);
    }
  };

  const escalateClaim = async (claimId) => {
    const reason = window.prompt('Briefly explain why Campus Security should review this claim:');
    if (!reason || reason.trim().length < 10) return;
    try {
      await apiRequest(`/claims/${claimId}/escalate`, {
        method: 'POST',
        body: { reason: reason.trim() }
      });
      await loadActivity();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Campus Activity</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your ownership claims, handover confirmations, and posted reports.
          </p>
        </div>
        <Link
          to="/report"
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + New Report
        </Link>
      </div>

      <div className="mt-6 flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab('claims')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'claims'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          My Submitted Claims ({myClaims.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('items')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'items'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          My Posted Reports ({myItems.length})
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 h-48 animate-pulse rounded-2xl bg-white" />
      ) : tab === 'claims' ? (
        myClaims.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            You haven&apos;t submitted any claims yet.
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {myClaims.map((claim) => {
              const meta = CLAIM_STATUS_META[claim.status] || CLAIM_STATUS_META.pending;
              return (
                <div
                  key={claim._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/items/${claim.itemId?._id}`}
                        className="text-base font-bold text-slate-900 hover:text-indigo-600"
                      >
                        {claim.itemId?.title || 'Item'}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Submitted {formatRelativeDate(claim.createdAt)} •{' '}
                        {claim.itemId?.campusLocation?.building}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-semibold ring-1 ring-inset ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-slate-700">
                    <strong>Answer:</strong> {claim.evidence?.verificationAnswer}
                  </p>

                  {claim.rejectionReason && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-rose-700">
                      <AlertCircle className="h-4 w-4" />
                      Reason: {claim.rejectionReason}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    {claim.status === 'approved' && !claim.handoverConfirmedByClaimant && (
                      <button
                        type="button"
                        onClick={() => confirmHandover(claim._id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm I Received the Item
                      </button>
                    )}
                    {claim.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => escalateClaim(claim._id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <ShieldAlert className="h-3.5 w-3.5 text-indigo-600" />
                        Escalate to Security Desk
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : myItems.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          You haven&apos;t posted any lost or found reports yet.
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {myItems.map((item) => {
            const sMeta = STATUS_META[item.status] || STATUS_META.open;
            return (
              <Link
                key={item.id}
                to={`/items/${item.id}`}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-indigo-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold uppercase text-indigo-600">
                      <FolderKanban className="h-3.5 w-3.5" />
                      {item.type}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${sMeta.badgeClass}`}
                    >
                      {sMeta.label}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{item.description}</p>
                </div>
                <p className="mt-4 text-xs font-medium text-indigo-600">
                  Manage claims &amp; matches →
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
