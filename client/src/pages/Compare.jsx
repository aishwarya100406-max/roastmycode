import { useRef, useState } from 'react';
import CodeInput from '../components/CodeInput.jsx';
import ReviewMarkdown from '../components/ReviewMarkdown.jsx';
import TypingIndicator from '../components/TypingIndicator.jsx';
import LevelSelector from '../components/LevelSelector.jsx';
import { streamCompare } from '../api.js';
import { extractWinner, stripScoreLine } from '../lib/extract.js';
import { LANGUAGES } from '../constants.js';

export default function Compare() {
  const [codeA, setCodeA] = useState('');
  const [codeB, setCodeB] = useState('');
  const [language, setLanguage] = useState('Python');
  const [context, setContext] = useState('');
  const [level, setLevel] = useState('balanced');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  const winner = extractWinner(result);
  const streaming = loading && result.length === 0;

  async function handleCompare() {
    if (!codeA.trim() || !codeB.trim() || loading) return;
    abortRef.current = new AbortController();
    setLoading(true);
    setError('');
    setResult('');
    try {
      await streamCompare(
        { codeA, codeB, language, context, level },
        (chunk) => setResult((prev) => prev + chunk),
        abortRef.current.signal
      );
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Compare two snippets</h1>
        <p className="text-sm text-zinc-500">
          Two takes on the same problem — which one wins?
        </p>
      </div>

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
        <input
          type="text"
          value={context}
          onChange={(e) => setContext(e.target.value)}
          placeholder="Optional context"
          className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded bg-zinc-800 px-2 py-0.5 text-sm font-bold text-zinc-200">
              A
            </span>
            {winner === 'A' && <span className="text-sm text-emerald-400">🏆 Winner</span>}
          </div>
          <CodeInput value={codeA} onChange={setCodeA} language={language} />
        </div>
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded bg-zinc-800 px-2 py-0.5 text-sm font-bold text-zinc-200">
              B
            </span>
            {winner === 'B' && <span className="text-sm text-emerald-400">🏆 Winner</span>}
          </div>
          <CodeInput value={codeB} onChange={setCodeB} language={language} />
        </div>
      </div>

      <button
        onClick={handleCompare}
        disabled={loading || !codeA.trim() || !codeB.trim()}
        className="w-full rounded-lg bg-orange-500 px-4 py-3 font-semibold text-white shadow-lg shadow-orange-500/20 hover:bg-orange-400 disabled:opacity-50"
      >
        {loading ? 'Comparing…' : '⚔️ Compare'}
      </button>
      {error && <p className="text-sm text-red-400">{error}</p>}

      {(result || loading) && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
          {streaming && <TypingIndicator />}
          {result && (
            <>
              {winner && (
                <div className="mb-3 inline-block rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-3 py-1 font-bold text-emerald-300">
                  Winner: {winner === 'TIE' ? 'Tie' : `Option ${winner}`}
                </div>
              )}
              <ReviewMarkdown text={stripScoreLine(result)} />
              {loading && (
                <span className="inline-block h-4 w-2 animate-blink bg-orange-400 align-middle" />
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
