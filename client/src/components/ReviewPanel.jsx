import { useState } from 'react';
import ReviewMarkdown from './ReviewMarkdown.jsx';
import ScoreBadge from './ScoreBadge.jsx';
import DiffView from './DiffView.jsx';
import { extractScore, stripScoreLine, extractRewrite } from '../lib/extract.js';

function downloadMarkdown(text, name = 'roast') {
  const blob = new Blob([text], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Renders a review: score badge + markdown body, plus (when not streaming)
 * an export button and an optional original-vs-rewrite diff toggle.
 */
export default function ReviewPanel({
  text,
  loading = false,
  originalCode,
  showDiff = true,
}) {
  const [diffOpen, setDiffOpen] = useState(false);

  const score = extractScore(text);
  const body = stripScoreLine(text);
  const rewrite = extractRewrite(text);
  const canDiff = showDiff && !loading && originalCode && rewrite;

  return (
    <div>
      {score !== null && (
        <div className="mb-3">
          <ScoreBadge score={score} size="lg" />
        </div>
      )}

      <ReviewMarkdown text={body} />
      {loading && (
        <span className="inline-block h-4 w-2 animate-blink bg-orange-400 align-middle" />
      )}

      {!loading && text && (
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-zinc-800 pt-4">
          <button
            onClick={() => downloadMarkdown(text)}
            className="rounded-md bg-zinc-800 px-3 py-1.5 text-sm font-medium hover:bg-zinc-700"
          >
            ⬇ Export .md
          </button>
          {canDiff && (
            <button
              onClick={() => setDiffOpen((v) => !v)}
              className="rounded-md bg-zinc-800 px-3 py-1.5 text-sm font-medium hover:bg-zinc-700"
            >
              {diffOpen ? 'Hide diff' : '⇄ View diff vs rewrite'}
            </button>
          )}
        </div>
      )}

      {canDiff && diffOpen && (
        <div className="mt-4">
          <div className="mb-2 flex gap-4 text-xs text-zinc-500">
            <span className="text-red-400">– your code</span>
            <span className="text-emerald-400">+ suggested rewrite</span>
          </div>
          <DiffView original={originalCode} rewritten={rewrite} />
        </div>
      )}
    </div>
  );
}
