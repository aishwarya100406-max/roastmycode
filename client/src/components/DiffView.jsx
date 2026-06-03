import { useMemo } from 'react';
import { diffLines } from 'diff';

// Inline line-level diff between the original code and the AI's rewrite.
export default function DiffView({ original, rewritten }) {
  const parts = useMemo(
    () => diffLines(original || '', rewritten || ''),
    [original, rewritten]
  );

  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900 font-mono text-xs leading-relaxed">
      {parts.map((part, i) => {
        const lines = part.value.replace(/\n$/, '').split('\n');
        const cls = part.added
          ? 'bg-emerald-500/10 text-emerald-300'
          : part.removed
          ? 'bg-red-500/10 text-red-300'
          : 'text-zinc-400';
        const sign = part.added ? '+' : part.removed ? '-' : ' ';
        return lines.map((line, j) => (
          <div key={`${i}-${j}`} className={`whitespace-pre px-3 ${cls}`}>
            <span className="mr-2 select-none opacity-50">{sign}</span>
            {line}
          </div>
        ));
      })}
    </div>
  );
}
