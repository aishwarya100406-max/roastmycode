import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ReviewPanel from '../components/ReviewPanel.jsx';
import ScoreBadge from '../components/ScoreBadge.jsx';
import { api } from '../api.js';

export default function History() {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    try {
      setItems(await api.history());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function openReview(id) {
    try {
      setSelected(await api.getReview(id));
    } catch (e) {
      setError(e.message);
    }
  }

  async function remove(id, e) {
    e.stopPropagation();
    if (!confirm('Delete this review permanently?')) return;
    await api.deleteReview(id);
    setItems((prev) => prev.filter((r) => r.id !== id));
    if (selected?.id === id) setSelected(null);
  }

  if (loading) return <p className="text-zinc-500">Loading your roasts…</p>;
  if (error) return <p className="text-red-400">{error}</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Your review history</h1>

      {items.length === 0 ? (
        <p className="text-zinc-500">
          No reviews yet.{' '}
          <Link to="/roast" className="text-orange-400 underline">
            Roast something →
          </Link>
        </p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <ul className="space-y-3">
            {items.map((r) => (
              <li
                key={r.id}
                onClick={() => openReview(r.id)}
                className={`cursor-pointer rounded-lg border p-4 transition hover:border-orange-500/60 ${
                  selected?.id === r.id
                    ? 'border-orange-500/60 bg-zinc-900'
                    : 'border-zinc-800 bg-zinc-900/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs font-medium text-orange-300">
                      {r.kind === 'pr' ? '🔀 PR' : r.language}
                    </span>
                    {r.score !== null && r.score !== undefined && (
                      <ScoreBadge score={r.score} />
                    )}
                  </div>
                  <button
                    onClick={(e) => remove(r.id, e)}
                    className="text-xs text-zinc-500 hover:text-red-400"
                  >
                    Delete
                  </button>
                </div>
                <pre className="mt-2 truncate font-mono text-xs text-zinc-500">
                  {r.code_preview}
                </pre>
                <div className="mt-2 text-xs text-zinc-600">
                  {new Date(r.created_at + 'Z').toLocaleString()}
                </div>
              </li>
            ))}
          </ul>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
            {selected ? (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-semibold">
                    {selected.kind === 'pr' ? 'PR review' : `${selected.language} review`}
                  </h2>
                  <Link
                    to={`/review/${selected.share_id}`}
                    className="text-sm text-orange-400 hover:underline"
                  >
                    Public link →
                  </Link>
                </div>
                <ReviewPanel
                  text={selected.review}
                  originalCode={selected.code}
                  showDiff={selected.kind !== 'pr'}
                />
              </>
            ) : (
              <p className="text-sm text-zinc-500">
                Select a review on the left to read the full roast.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
