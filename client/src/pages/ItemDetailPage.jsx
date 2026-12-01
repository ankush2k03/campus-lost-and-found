import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  User
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { EvidenceFileButton } from '../components/EvidenceFileButton.jsx';
import { TagInput } from '../components/TagInput.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  CLAIM_STATUS_META,
  formatRelativeDate,
  getCategoryLabel,
  STATUS_META
} from '../utils/constants.js';

export function ItemDetailPage() {
  const { id } = useParams();
  const { user, isSecurityOrAdmin } = useAuth();

  const [item, setItem] = useState(null);
  const [claims, setClaims] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Claim submission form state
  const [verificationAnswer, setVerificationAnswer] = useState('');
  const [identificationMarks, setIdentificationMarks] = useState([]);
  const [serialOrImei, setSerialOrImei] = useState('');
  const [notes, setNotes] = useState('');
  const [invoiceDocs, setInvoiceDocs] = useState([]);
  const [proofImages, setProofImages] = useState([]);
  const [submittingClaim, setSubmittingClaim] = useState(false);

  // Reviewer decision state
  const [handoverMethodMap, setHandoverMethodMap] = useState({});
  const [rejectReasonMap, setRejectReasonMap] = useState({});

  const posterId = item?.postedBy?._id || item?.postedBy;
  const isOwner = Boolean(user && posterId && String(posterId) === String(user.id));
  const canReview = isOwner || isSecurityOrAdmin;

  const loadItemData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/items/${id}`);
      setItem(data.item);

      const currentPosterId = data.item.postedBy?._id || data.item.postedBy;
      const viewerIsReviewer =
        (user && String(currentPosterId) === String(user.id)) || isSecurityOrAdmin;

      if (viewerIsReviewer) {
        const [claimsData, matchesData] = await Promise.all([
          apiRequest(`/items/${id}/claims`),
          apiRequest(`/items/${id}/matches`)
        ]);
        setClaims(claimsData.claims || []);
        setMatches(matchesData.matches || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, user, isSecurityOrAdmin]);

  useEffect(() => {
    loadItemData();
  }, [loadItemData]);

  const handleSubmitClaim = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSubmittingClaim(true);

    try {
      const formData = new FormData();
      formData.append('verificationAnswer', verificationAnswer);
      if (identificationMarks.length > 0) {
        formData.append('identificationMarks', JSON.stringify(identificationMarks));
      }
      if (serialOrImei.trim()) formData.append('serialOrImei', serialOrImei.trim());
      if (notes.trim()) formData.append('notes', notes.trim());
      for (const file of invoiceDocs) formData.append('invoiceDocs', file);
      for (const file of proofImages) formData.append('proofImages', file);

      await apiRequest(`/items/${id}/claims`, {
        method: 'POST',
        body: formData,
        isFormData: true
      });

      setFeedback('Claim and ownership evidence submitted! Track status in My Activity.');
      setVerificationAnswer('');
      setIdentificationMarks([]);
      setSerialOrImei('');
      setNotes('');
      setInvoiceDocs([]);
      setProofImages([]);
    } catch (err) {
      setError(err.details?.[0]?.message || err.message);
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleDecision = async (claimId, decision) => {
    setError('');
    setFeedback('');
    try {
      const body =
        decision === 'approved'
          ? {
              decision: 'approved',
              handoverMethod: handoverMethodMap[claimId] || 'security_desk'
            }
          : {
              decision: 'rejected',
              rejectionReason:
                rejectReasonMap[claimId]?.trim() || 'Provided evidence did not match item details.'
            };

      await apiRequest(`/claims/${claimId}/decision`, {
        method: 'PATCH',
        body
      });
      setFeedback(`Claim ${decision} successfully.`);
      await loadItemData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleConfirmHandover = async (claimId) => {
    setError('');
    try {
      await apiRequest(`/claims/${claimId}/confirm-handover`, { method: 'POST' });
      setFeedback('Handover confirmation recorded.');
      await loadItemData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="h-80 animate-pulse rounded-3xl bg-white shadow-xs" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-lg font-semibold text-slate-800">{error || 'Item not found'}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-semibold text-indigo-600">
          ← Back to Campus Feed
        </Link>
      </div>
    );
  }

  const statusMeta = STATUS_META[item.status] || STATUS_META.open;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link
        to="/"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Campus Feed
      </Link>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Item Card */}
        <div className="space-y-6 lg:col-span-2">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
            {item.publicImages?.length > 0 && (
              <div className="grid gap-2 bg-slate-100 p-2 sm:grid-cols-2">
                {item.publicImages.map((img, i) => (
                  <img
                    key={img.storageKey || i}
                    src={img.url}
                    alt={`${item.title} ${i + 1}`}
                    className="h-56 w-full rounded-2xl object-cover"
                  />
                ))}
              </div>
            )}

            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-bold uppercase ${
                    item.type === 'lost'
                      ? 'bg-rose-600 text-white'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {item.type}
                </span>
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-semibold ring-1 ring-inset ${statusMeta.badgeClass}`}
                >
                  {statusMeta.label}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-medium text-slate-700">
                  {getCategoryLabel(item.category)}
                </span>
              </div>

              <h1 className="mt-4 text-2xl font-bold text-slate-900">{item.title}</h1>
              {item.brandModel && (
                <p className="mt-1 text-sm font-semibold text-indigo-600">{item.brandModel}</p>
              )}

              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {item.description}
              </p>

              <div className="mt-6 grid gap-3 border-t border-slate-100 pt-4 text-sm text-slate-600 sm:grid-cols-3">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  <span>
                    {item.campusLocation?.building}
                    {item.campusLocation?.areaDetail ? ` (${item.campusLocation.areaDetail})` : ''}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-slate-400" />
                  <span>{formatRelativeDate(item.dateTimeLostOrFound)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-slate-400" />
                  <span>Posted by {item.postedBy?.name || 'Campus Member'}</span>
                </div>
              </div>

              {item.securityCustody?.inCustody && (
                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                  <div>
                    <p className="font-semibold">Held at Campus Security Desk</p>
                    <p className="text-xs text-indigo-700">
                      Custody Tag: <strong>{item.securityCustody.custodyTagNumber}</strong> •
                      Location: {item.securityCustody.deskLocation}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Private Evidence Panel (Only Owner or Security) */}
          {canReview && (item.ownerEvidence || item.finderVerification) && (
            <div className="rounded-3xl border border-indigo-200 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Private Ownership &amp; Verification Evidence
                </h2>
              </div>

              {item.ownerEvidence && (
                <div className="mt-4 space-y-3 text-sm">
                  {item.ownerEvidence.serialLast4 && (
                    <p>
                      <span className="font-medium text-slate-600">Serial / IMEI (masked):</span>{' '}
                      <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold">
                        ****{item.ownerEvidence.serialLast4}
                      </code>
                    </p>
                  )}

                  {item.ownerEvidence.identificationMarks?.length > 0 && (
                    <div>
                      <p className="font-medium text-slate-600">Identification Marks:</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {item.ownerEvidence.identificationMarks.map((mark, idx) => (
                          <span
                            key={idx}
                            className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                          >
                            {mark}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {(item.ownerEvidence.invoiceDocs?.length > 0 ||
                    item.ownerEvidence.ownershipPhotos?.length > 0) && (
                    <div>
                      <p className="mb-2 font-medium text-slate-600">
                        Uploaded Invoices &amp; Ownership Photos (5-min Signed Access):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {[
                          ...(item.ownerEvidence.invoiceDocs || []),
                          ...(item.ownerEvidence.ownershipPhotos || [])
                        ].map((file) => (
                          <EvidenceFileButton
                            key={file.storageKey}
                            resourceType="item"
                            resourceId={item.id}
                            file={file}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {item.finderVerification && (
                <div className="mt-4 space-y-2 text-sm">
                  {item.finderVerification.hiddenIdentificationNotes && (
                    <p>
                      <span className="font-medium text-slate-600">Private Finder Notes:</span>{' '}
                      {item.finderVerification.hiddenIdentificationNotes}
                    </p>
                  )}
                  {item.finderVerification.observedSerialLast4 && (
                    <p>
                      <span className="font-medium text-slate-600">Observed Serial (masked):</span>{' '}
                      <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold">
                        ****{item.finderVerification.observedSerialLast4}
                      </code>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Claims Review Panel (Owner / Security) */}
          {canReview && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">
                Submitted Claims &amp; Ownership Proof ({claims.length})
              </h2>

              {claims.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  No claims have been submitted for this item yet.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {claims.map((claim) => {
                    const cMeta = CLAIM_STATUS_META[claim.status] || CLAIM_STATUS_META.pending;
                    return (
                      <div
                        key={claim._id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {claim.claimantId?.name || 'Student'}{' '}
                              <span className="text-xs font-normal text-slate-500">
                                ({claim.claimantId?.email})
                              </span>
                            </p>
                            <p className="text-xs text-slate-500">
                              Submitted {formatRelativeDate(claim.createdAt)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {claim.evidence?.serialMatchStatus === 'exact_match' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Serial Match (****{claim.evidence.serialLast4Provided})
                              </span>
                            )}
                            {claim.evidence?.serialMatchStatus === 'not_matched' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Serial Mismatch
                              </span>
                            )}
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${cMeta.badgeClass}`}
                            >
                              {cMeta.label}
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 space-y-2 text-sm text-slate-700">
                          <p>
                            <span className="font-semibold">Verification Answer:</span>{' '}
                            {claim.evidence?.verificationAnswer}
                          </p>
                          {claim.evidence?.identificationMarks?.length > 0 && (
                            <p>
                              <span className="font-semibold">Marks Described:</span>{' '}
                              {claim.evidence.identificationMarks.join(', ')}
                            </p>
                          )}
                          {claim.evidence?.notes && (
                            <p>
                              <span className="font-semibold">Notes:</span> {claim.evidence.notes}
                            </p>
                          )}
                        </div>

                        {(claim.evidence?.invoiceDocs?.length > 0 ||
                          claim.evidence?.proofImages?.length > 0) && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {[
                              ...(claim.evidence.invoiceDocs || []),
                              ...(claim.evidence.proofImages || [])
                            ].map((file) => (
                              <EvidenceFileButton
                                key={file.storageKey}
                                resourceType="claim"
                                resourceId={claim._id}
                                file={file}
                              />
                            ))}
                          </div>
                        )}

                        {['pending', 'escalated'].includes(claim.status) && (
                          <div className="mt-4 flex flex-col gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:items-center">
                            <select
                              value={handoverMethodMap[claim._id] || 'security_desk'}
                              onChange={(e) =>
                                setHandoverMethodMap((prev) => ({
                                  ...prev,
                                  [claim._id]: e.target.value
                                }))
                              }
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium"
                            >
                              <option value="security_desk">Handover at Security Desk</option>
                              <option value="direct_campus_meet">Direct Campus Meet</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => handleDecision(claim._id, 'approved')}
                              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              Approve Claim
                            </button>

                            <input
                              type="text"
                              placeholder="Reason if rejecting..."
                              value={rejectReasonMap[claim._id] || ''}
                              onChange={(e) =>
                                setRejectReasonMap((prev) => ({
                                  ...prev,
                                  [claim._id]: e.target.value
                                }))
                              }
                              className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleDecision(claim._id, 'rejected')}
                              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                            >
                              Reject
                            </button>
                          </div>
                        )}

                        {claim.status === 'approved' && item.status !== 'resolved' && (
                          <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">
                            <span className="text-xs text-slate-600">
                              Handover Method: <strong>{claim.handoverMethod}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleConfirmHandover(claim._id)}
                              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                            >
                              Confirm Item Handed Over
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar: Submit Claim OR Potential Matches */}
        <div className="space-y-6">
          {!isOwner && ['open', 'claim_pending', 'handed_to_security'].includes(item.status) && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">
                {item.type === 'found'
                  ? 'Claim This Item with Proof'
                  : 'Found This Item? Submit Details'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Your evidence is shared only with the post owner and Campus Security.
              </p>

              {item.verificationPrompt && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <p className="font-semibold">Finder Verification Question:</p>
                  <p className="mt-0.5">{item.verificationPrompt}</p>
                </div>
              )}

              <form onSubmit={handleSubmitClaim} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Verification Answer *
                  </label>
                  <textarea
                    required
                    minLength={2}
                    rows={2}
                    value={verificationAnswer}
                    onChange={(e) => setVerificationAnswer(e.target.value)}
                    placeholder="Answer the prompt or describe how you found/own it..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Identification Marks
                  </label>
                  <TagInput
                    values={identificationMarks}
                    onChange={setIdentificationMarks}
                    placeholder="e.g., Scratch on left hinge"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Serial / IMEI Number (if applicable)
                  </label>
                  <input
                    type="text"
                    value={serialOrImei}
                    onChange={(e) => setSerialOrImei(e.target.value)}
                    placeholder="Checked automatically against hashed serial"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Purchase Invoice / Receipt (PDF or Image)
                  </label>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => setInvoiceDocs(Array.from(e.target.files || []).slice(0, 2))}
                    className="mt-1 block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Additional Proof Photos (box, selfie, warranty)
                  </label>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setProofImages(Array.from(e.target.files || []).slice(0, 3))}
                    className="mt-1 block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-100 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Additional Notes
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferred campus pickup time..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingClaim}
                  className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                >
                  {submittingClaim ? 'Submitting Evidence...' : 'Submit Claim & Evidence'}
                </button>
              </form>
            </div>
          )}

          {canReview && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900">Auto-Matched Reports</h2>
              </div>
              {matches.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  No high-confidence opposite-type matches yet.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {matches.map((m) => (
                    <Link
                      key={m.itemId}
                      to={`/items/${m.itemId}`}
                      className="block rounded-xl border border-slate-200 p-3 hover:border-indigo-300 hover:bg-indigo-50/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase text-indigo-600">
                          {m.type}
                        </span>
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                          Score {m.score}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">{m.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {m.campusLocation?.building} • {m.reasons.join(', ')}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
