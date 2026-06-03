import { LEVELS } from '../constants.js';

export default function LevelSelector({ value, onChange }) {
  return (
    <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-1">
      {LEVELS.map((l) => (
        <button
          key={l.id}
          type="button"
          title={l.hint}
          onClick={() => onChange(l.id)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            value === l.id
              ? 'bg-orange-500 text-white'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
