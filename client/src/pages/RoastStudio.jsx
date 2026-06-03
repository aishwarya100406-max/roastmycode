import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CodeInput from '../components/CodeInput.jsx';
import ReviewPanel from '../components/ReviewPanel.jsx';
import TypingIndicator from '../components/TypingIndicator.jsx';
import LevelSelector from '../components/LevelSelector.jsx';
import SourceImport from '../components/SourceImport.jsx';
import FollowUpChat from '../components/FollowUpChat.jsx';
import { streamReview } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { LANGUAGES } from '../constants.js';

export default function RoastStudio() {
  const { user, guestReviewsLeft, recordGuestReview } = useAuth();
  const navigate = useNavigate();

  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('Python');
  const [context, setContext] = useState('');
  const [level, setLevel] = useState('balanced');
  const [review, setReview] = useState('');
  const [reviewedCode, setReviewedCode] = useState('');
  const [reviewedLang, setReviewedLang] = useState('Python');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shareId, setShareId] = useState(null);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef(null);

  const guestBlocked = !user && guestReviewsLeft <= 0;
  const streaming = loading && review.length === 0;
  const done = !loading && !!review && !!shareId;

  async function handleRoast() {
    if (!code.trim() || loading || guestBlocked) return;

    abortRef.current = new AbortController();
    setLoading(true);
    setError('');
    setReview('');
    setShareId(null);
    setCopied(false);
    setReviewedCode(code);
    setReviewedLang(language);

    try {
      const id = await streamReview(
        { code, language, context, level },
        (chunk) => setReview((prev) => prev + chunk),
        abortRef.current.signal
      );
      setShareId(id);
      if (!user) recordGuestReview();
    } catch (e) {
      if (e.name === 'AbortError') setError('Roast stopped.');
      else setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function stop() {
    abortRef.current?.abort();
  }

  function copyShareLink() {
    navigator.clipboard.writeText(`${window.location.origin}/review/${shareId}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function importSource({ code: imported, language: lang }) {
    setCode(imported);
    if (lang && LANGUAGES.includes(lang)) setLanguage(lang);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Roast Studio</h1>
          <p className="text-sm text-zinc-500">Paste it. Pick the language. Brace yourself.</p>
        </div>
        {!user && (
          <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-300">
            Guest · {guestReviewsLeft} free roast{guestReviewsLeft === 1 ? '' : 's'} left
          </span>
        )}
      </div>

      {guestBlocked && (
        <div className="rounded-lg border border-orange-500/40 bg-orange-500/10 p-4 text-sm text-orange-200">
          You’ve used your 3 free roasts.{' '}
          <Link to="/signup" className="font-semibold underline">
            Sign up
          </Link>{' '}
          to keep roasting and save your history.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Input column */}
        <div className="space-y-4">
          <SourceImport onImport={importSource} />

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <LevelSelector value={level} onChange={setLevel} />
          </div>

          <input
            type="text"
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="Optional context (e.g. “a sorting function for a backend API”)"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
          />

          <CodeInput value={code} onChange={setCode} language={language} />

          <div className="flex gap-3">
            <button
              onClick={handleRoast}
              disabled={loading || !code.trim() || guestBlocked}
              className="flex-1 rounded-lg bg-orange-500 px-4 py-3 font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Roasting…' : done ? '🔁 Roast again' : '🔥 Roast It'}
            </button>
            {loading && (
              <button
                onClick={stop}
                className="rounded-lg border border-zinc-700 px-4 py-3 font-semibold text-zinc-300 hover:bg-zinc-800"
              >
                ◼ Stop
              </button>
            )}
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
        </div>

        {/* Output column */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
          {!review && !loading && (
            <p className="text-sm text-zinc-500">
              Your review will stream in here, section by section.
            </p>
          )}
          {streaming && <TypingIndicator />}
          {review && (
            <ReviewPanel text={review} loading={loading} originalCode={reviewedCode} />
          )}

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

          {done && (
            <FollowUpChat code={reviewedCode} language={reviewedLang} review={review} />
          )}
        </div>
      </div>
    </div>
  );
}
