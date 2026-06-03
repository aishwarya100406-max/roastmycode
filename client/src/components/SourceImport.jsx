import { useRef, useState } from 'react';
import { api } from '../api.js';
import { langFromFilename } from '../lib/extract.js';

/**
 * Import code into the editor from a local file (drop/pick) or a GitHub file
 * URL. Calls onImport({ code, language }) when source is loaded.
 */
export default function SourceImport({ onImport }) {
  const fileRef = useRef(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(file) {
    if (!file) return;
    setError('');
    const code = await file.text();
    onImport({ code, language: langFromFilename(file.name) });
  }

  async function handleUrl(e) {
    e.preventDefault();
    if (!url.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      const { code, language } = await api.fetchSource(url.trim());
      onImport({ code, language });
      setUrl('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        handleFile(e.dataTransfer.files?.[0]);
      }}
      className="rounded-lg border border-dashed border-zinc-700 bg-zinc-900/40 p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="rounded-md bg-zinc-800 px-3 py-1.5 text-sm font-medium hover:bg-zinc-700"
        >
          📁 Upload file
        </button>
        <span className="text-xs text-zinc-600">or drop a file · or paste a GitHub URL</span>
        <input
          ref={fileRef}
          type="file"
          accept=".py,.js,.jsx,.mjs,.cjs,.ts,.tsx,.java,.cpp,.cc,.cxx,.hpp,.h,.go,text/*"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>

      <form onSubmit={handleUrl} className="mt-2 flex gap-2">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://github.com/owner/repo/blob/main/file.py"
          className="flex-1 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-sm focus:border-orange-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !url.trim()}
          className="rounded-md bg-zinc-800 px-3 py-1.5 text-sm font-medium hover:bg-zinc-700 disabled:opacity-50"
        >
          {busy ? 'Fetching…' : 'Import'}
        </button>
      </form>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
