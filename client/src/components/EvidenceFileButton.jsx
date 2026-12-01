import { useState } from 'react';
import { ExternalLink, FileText, Lock } from 'lucide-react';
import { apiRequest } from '../api/client.js';

export function EvidenceFileButton({ resourceType, resourceId, file }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleOpen = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        resourceType,
        resourceId,
        fileKey: file.storageKey
      });
      const data = await apiRequest(`/evidence/signed-url?${params.toString()}`);
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.message || 'Unable to open file');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={handleOpen}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-medium text-indigo-800 hover:bg-indigo-100 disabled:opacity-50"
      >
        <Lock className="h-3.5 w-3.5 text-indigo-600" />
        <FileText className="h-3.5 w-3.5" />
        <span className="max-w-44 truncate">{file.fileName || 'Private Evidence'}</span>
        <ExternalLink className="h-3 w-3" />
      </button>
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
