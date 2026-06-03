import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import hljs, { HLJS_LANG } from '../lib/hljs.js';
import ReviewPanel from '../components/ReviewPanel.jsx';
import { api } from '../api.js';

export default function PublicReview() {
  const { shareId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.getPublicReview(shareId).then(setData).catch((e) => setError(e.message));
  }, [shareId]);

  function copyLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (error)
    return (
      <div className="text-center">
        <p className="text-red-400">{error}</p>
        <Link to="/" className="mt-4 inline-block text-orange-400 underline">
          Back home
        </Link>
      </div>
    );
  if (!data) return <p className="text-zinc-500">Loading review…</p>;

  const langId =
    HLJS_LANG[data.language] || (data.kind === 'pr' ? 'diff' : 'plaintext');
  let codeHtml;
  try {
    codeHtml = hljs.highlight(data.code, { language: langId }).value;
  } catch {
    codeHtml = hljs.highlight(data.code, { language: 'plaintext' }).value;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Shared roast</h1>
          <p className="text-sm text-zinc-500">
            {data.language} · {new Date(data.created_at + 'Z').toLocaleString()}
          </p>
        </div>
        <button
          onClick={copyLink}
          className="rounded-md bg-zinc-800 px-3 py-1.5 text-sm font-medium hover:bg-zinc-700"
        >
          {copied ? '✓ Link copied' : '🔗 Copy link'}
        </button>
      </div>

      {data.context && (
        <p className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3 text-sm text-zinc-400">
          <span className="font-medium text-zinc-300">Context:</span> {data.context}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-400">
            {data.kind === 'pr' ? 'PR diff' : 'Submitted code'}
          </h2>
          <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900 p-4 text-sm">
            <code
              className={`hljs language-${langId}`}
              dangerouslySetInnerHTML={{ __html: codeHtml }}
            />
          </pre>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
          <ReviewPanel
            text={data.review}
            originalCode={data.code}
            showDiff={data.kind !== 'pr'}
          />
        </div>
      </div>

      <div className="text-center">
        <Link
          to="/roast"
          className="inline-block rounded-lg bg-orange-500 px-5 py-2.5 font-semibold text-white hover:bg-orange-400"
        >
          🔥 Roast your own code
        </Link>
      </div>
    </div>
  );
}
