import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  FileCheck2,
  Lock,
  Sparkles,
  UploadCloud
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { TagInput } from '../components/TagInput.jsx';
import { CAMPUS_BUILDINGS, ITEM_CATEGORIES } from '../utils/constants.js';

export function ReportItemPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialType = searchParams.get('type') === 'found' ? 'found' : 'lost';
  const [type, setType] = useState(initialType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('electronics');
  const [brandModel, setBrandModel] = useState('');
  const [building, setBuilding] = useState(CAMPUS_BUILDINGS[0]);
  const [areaDetail, setAreaDetail] = useState('');
  const [dateTimeLostOrFound, setDateTimeLostOrFound] = useState(
    new Date().toISOString().slice(0, 16)
  );
  const [description, setDescription] = useState('');
  const [publicImages, setPublicImages] = useState([]);

  // Lost item private proof of ownership
  const [identificationMarks, setIdentificationMarks] = useState([]);
  const [serialOrImei, setSerialOrImei] = useState('');
  const [invoiceDocs, setInvoiceDocs] = useState([]);
  const [ownershipPhotos, setOwnershipPhotos] = useState([]);

  // Found item verification
  const [verificationPrompt, setVerificationPrompt] = useState('');
  const [hiddenIdentificationNotes, setHiddenIdentificationNotes] = useState('');
  const [observedSerialOrImei, setObservedSerialOrImei] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('type', type);
      formData.append('title', title);
      formData.append('category', category);
      if (brandModel.trim()) formData.append('brandModel', brandModel.trim());
      formData.append(
        'campusLocation',
        JSON.stringify({ building, areaDetail: areaDetail.trim() || undefined })
      );
      formData.append('dateTimeLostOrFound', new Date(dateTimeLostOrFound).toISOString());
      formData.append('description', description);

      for (const file of publicImages) {
        formData.append('publicImages', file);
      }

      if (type === 'lost') {
        formData.append(
          'ownerEvidence',
          JSON.stringify({
            identificationMarks,
            serialOrImei: serialOrImei.trim() || undefined
          })
        );
        for (const file of invoiceDocs) {
          formData.append('invoiceDocs', file);
        }
        for (const file of ownershipPhotos) {
          formData.append('ownershipPhotos', file);
        }
      } else {
        formData.append('verificationPrompt', verificationPrompt);
        formData.append(
          'finderVerification',
          JSON.stringify({
            hiddenIdentificationNotes: hiddenIdentificationNotes.trim() || undefined,
            observedSerialOrImei: observedSerialOrImei.trim() || undefined
          })
        );
      }

      const data = await apiRequest('/items', {
        method: 'POST',
        body: formData,
        isFormData: true
      });
      setCreatedResult(data);
    } catch (err) {
      setError(err.details?.[0]?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (createdResult) {
    const { item, potentialMatches = [] } = createdResult;
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <FileCheck2 className="h-4 w-4" />
            Report Published Safely
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">{item.title}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Your private evidence and verification details are encrypted/hidden from the public feed.
          </p>

          {potentialMatches.length > 0 && (
            <div className="mt-6 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-indigo-900">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                Potential Matches Found Immediately ({potentialMatches.length})
              </div>
              <div className="mt-3 space-y-2.5">
                {potentialMatches.map((m) => (
                  <Link
                    key={m.itemId}
                    to={`/items/${m.itemId}`}
                    className="flex items-center justify-between rounded-xl border border-indigo-100 bg-white p-3.5 transition hover:border-indigo-300"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{m.title}</p>
                      <p className="text-xs text-slate-500">
                        {m.campusLocation?.building} • Reasons: {m.reasons.join(', ')}
                      </p>
                    </div>
                    <span className="rounded-full bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white">
                      Score {m.score}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate(`/items/${item.id}`)}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              View Item Page
            </button>
            <Link
              to="/"
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Campus Feed
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Report a Lost or Found Item</h1>
        <p className="mt-1 text-sm text-slate-600">
          Public details help students recognize the item. Private evidence stays protected.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Lost / Found Switcher */}
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
          <button
            type="button"
            onClick={() => setType('lost')}
            className={`rounded-xl py-3 text-sm font-semibold transition ${
              type === 'lost'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            I Lost an Item
          </button>
          <button
            type="button"
            onClick={() => setType('found')}
            className={`rounded-xl py-3 text-sm font-semibold transition ${
              type === 'found'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            I Found an Item
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Public Item Details */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">1. Public Item Information</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Item Title *</label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Apple MacBook Air M2"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Brand / Model
              </label>
              <input
                type="text"
                value={brandModel}
                onChange={(e) => setBrandModel(e.target.value)}
                placeholder="e.g., Dell XPS 13, Sony WH-1000XM5"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Date &amp; Time *
              </label>
              <input
                type="datetime-local"
                required
                value={dateTimeLostOrFound}
                onChange={(e) => setDateTimeLostOrFound(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Campus Building *
              </label>
              <select
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {CAMPUS_BUILDINGS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Room / Floor / Landmark
              </label>
              <input
                type="text"
                value={areaDetail}
                onChange={(e) => setAreaDetail(e.target.value)}
                placeholder="e.g., 2nd Floor Quiet Study Area"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Public Description *
            </label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe color, case, and where it was seen—avoid posting raw serial or ID numbers here."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Public Photos (optional, up to 4 JPG/PNG/WebP)
            </label>
            <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/40">
              <UploadCloud className="h-5 w-5 text-indigo-600" />
              <span>
                {publicImages.length > 0
                  ? `${publicImages.length} file(s) selected`
                  : 'Click to upload public photos'}
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setPublicImages(Array.from(e.target.files || []).slice(0, 4))}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Proof of Evidence Section */}
        <div className="space-y-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              {type === 'lost'
                ? '2. Private Proof of Ownership (Hidden from Public Feed)'
                : '2. Finder Verification Setup'}
            </h2>
          </div>

          {type === 'lost' ? (
            <>
              <p className="text-xs text-slate-600">
                Only visible to you and Campus Security Staff. Invoices are stored privately and
                opened via 5-minute signed links.
              </p>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Identification Marks (scratches, stickers, engravings)
                </label>
                <TagInput
                  values={identificationMarks}
                  onChange={setIdentificationMarks}
                  placeholder="e.g., Scratch near USB-C port"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Serial Number / IMEI (for electronics — hashed via HMAC-SHA256)
                </label>
                <input
                  type="text"
                  value={serialOrImei}
                  onChange={(e) => setSerialOrImei(e.target.value)}
                  placeholder="Only last 4 characters are shown to reviewers"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Purchase Invoice / Warranty PDF or Photo (max 2)
                  </label>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => setInvoiceDocs(Array.from(e.target.files || []).slice(0, 2))}
                    className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Prior Ownership Photos (max 3)
                  </label>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      setOwnershipPhotos(Array.from(e.target.files || []).slice(0, 3))
                    }
                    className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-900"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Public Verification Question for Claimants *
                </label>
                <input
                  type="text"
                  required
                  value={verificationPrompt}
                  onChange={(e) => setVerificationPrompt(e.target.value)}
                  placeholder="e.g., What sticker is on the laptop lid or what is inside the pouch?"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Private Finder Notes (hidden from claimants)
                </label>
                <textarea
                  rows={2}
                  value={hiddenIdentificationNotes}
                  onChange={(e) => setHiddenIdentificationNotes(e.target.value)}
                  placeholder="Record the exact answer, wallet contents, or marks you observed."
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Observed Serial / IMEI (if visible on item back/tray)
                </label>
                <input
                  type="text"
                  value={observedSerialOrImei}
                  onChange={(e) => setObservedSerialOrImei(e.target.value)}
                  placeholder="Stored as a secure hash for automatic claimant verification"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
        >
          {submitting ? 'Submitting Report...' : 'Publish Campus Report'}
        </button>
      </form>
    </div>
  );
}
