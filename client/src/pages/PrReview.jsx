import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ReviewPanel from '../components/ReviewPanel.jsx';
import TypingIndicator from '../components/TypingIndicator.jsx';
import LevelSelector from '../components/LevelSelector.jsx';
import { streamPrReview } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function PrReview() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [url, setUrl] = useState('');
  const [level, setLevel] = useState('balanced');
  const [review, setReview] = useState('');
  const [title, setTitle] = useState('');
  const [shareId, setShareId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const abortRef = useRef(null);

  const streaming = loading && review.length === 0;

  async function handleReview() {
    if (!url.trim() || loading) return;
    abortRef.current = new AbortController();
    setLoading(true);
    setError('');
    setReview('');
    setShareId(null);
    setTitle('');
    try {
      const { shareId: id, title: t } = await streamPrReview(
        { url, level },
        (chunk) => setReview((prev) => prev + chunk),
        abortRef.current.signal
      );
      setShareId(id);
      if (t) setTitle(t);
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function copyShareLink() {
    navigator.clipboard.writeText(`${window.location.origin}/review/${shareId}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Roast a GitHub PR</h1>
        <p className="text-sm text-zinc-500">
          Paste a public pull request URL — we’ll review the diff.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://github.com/owner/repo/pull/123"
          className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
        />
        <LevelSelector value={level} onChange={setLevel} />
      </div>

      <button
        onClick={handleReview}
        disabled={loading || !url.trim()}
        className="w-full rounded-lg bg-orange-500 px-4 py-3 font-semibold text-white shadow-lg shadow-orange-500/20 hover:bg-orange-400 disabled:opacity-50"
      >
        {loading ? 'Reviewing…' : '🔥 Review this PR'}
      </button>
      {!user && (
        <p className="text-xs text-zinc-500">
          Tip: log in to save PR reviews to your history.
        </p>
      )}
      {error && <p className="text-sm text-red-400">{error}</p>}

      {(review || loading) && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
          {title && (
            <h2 className="mb-3 font-semibold text-zinc-200">{title}</h2>
          )}
          {streaming && <TypingIndicator />}
          {review && <ReviewPanel text={review} loading={loading} showDiff={false} />}

          {shareId && !loading && (
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-zinc-800 pt-4">
              <button
                onClick={copyShareLink}
                className="rounded-md bg-zinc-800 px-3 py-1.5 text-sm font-medium hover:bg-zinc-700"
              >
                {copied ? '✓ Link copied' : '🔗 Copy share link'}
              </button>
              <button
                onClick={() => navigate(`/review/${shareId}`)}
                className="text-sm text-zinc-400 hover:text-white"
              >
                Open public page →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
