// Color-coded 0-10 quality score.
function tone(score) {
  if (score >= 8) return 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300';
  if (score >= 5) return 'border-amber-500/50 bg-amber-500/10 text-amber-300';
  return 'border-red-500/50 bg-red-500/10 text-red-300';
}

export default function ScoreBadge({ score, size = 'md' }) {
  if (score === null || score === undefined) return null;
  const big = size === 'lg';
  return (
    <div
      className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1 font-bold ${tone(
        score
      )} ${big ? 'text-2xl' : 'text-sm'}`}
      title="Code quality score"
    >
      <span>{score}</span>
      <span className={big ? 'text-base opacity-60' : 'text-xs opacity-60'}>/10</span>
    </div>
  );
}
