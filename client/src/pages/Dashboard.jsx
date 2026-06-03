import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { api } from '../api.js';
import ScoreBadge from '../components/ScoreBadge.jsx';

function Stat({ value, label, accent }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 text-center">
      <div className={`text-4xl font-extrabold ${accent || 'text-orange-400'}`}>{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wide text-zinc-500">{label}</div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.meStats().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="text-red-400">{error}</p>;
  if (!data) return <p className="text-zinc-500">Loading your stats…</p>;

  const empty = data.totalReviews === 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Your dashboard</h1>
        <p className="text-sm text-zinc-500">Track your roasting streak and code quality over time.</p>
      </div>

      {empty ? (
        <p className="text-zinc-500">
          No reviews yet.{' '}
          <Link to="/roast" className="text-orange-400 underline">
            Roast something →
          </Link>
        </p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat value={`${data.currentStreak}🔥`} label="Current streak (days)" />
            <Stat value={data.longestStreak} label="Longest streak" accent="text-zinc-100" />
            <Stat value={data.totalReviews} label="Total reviews" accent="text-zinc-100" />
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 text-center">
              <div className="flex justify-center">
                {data.avgScore !== null ? (
                  <ScoreBadge score={Math.round(data.avgScore)} size="lg" />
                ) : (
                  <span className="text-4xl font-extrabold text-zinc-600">—</span>
                )}
              </div>
              <div className="mt-1 text-xs uppercase tracking-wide text-zinc-500">
                Avg score {data.avgScore !== null ? `(${data.avgScore})` : ''}
              </div>
            </div>
          </div>

          <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-400">
              Score trend (last {data.trend.length})
            </h2>
            {data.trend.length < 2 ? (
              <p className="text-sm text-zinc-500">
                Do a few more reviews to see your quality trend.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={data.trend}>
                  <CartesianGrid stroke="#27272a" vertical={false} />
                  <XAxis dataKey="index" tick={{ fill: '#a1a1aa', fontSize: 12 }} axisLine={{ stroke: '#3f3f46' }} tickLine={false} />
                  <YAxis domain={[0, 10]} tick={{ fill: '#a1a1aa', fontSize: 12 }} axisLine={{ stroke: '#3f3f46' }} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: 8, color: '#fafafa' }}
                    labelFormatter={(i) => `Review #${i}`}
                  />
                  <Line type="monotone" dataKey="score" stroke="#fb923c" strokeWidth={2} dot={{ r: 3, fill: '#fb923c' }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </section>

          {data.languages.length > 0 && (
            <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-400">
                Languages you roast
              </h2>
              <div className="flex flex-wrap gap-2">
                {data.languages.map((l) => (
                  <span key={l.language} className="rounded-full bg-zinc-800 px-3 py-1 text-sm">
                    {l.language} <span className="text-orange-400">{l.count}</span>
                  </span>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
