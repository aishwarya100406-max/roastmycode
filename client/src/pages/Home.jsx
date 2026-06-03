import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { api } from '../api.js';

const BAR_COLORS = ['#fb923c', '#f97316', '#fdba74', '#ea580c', '#fed7aa', '#c2410c'];

export default function Home() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.stats().then(setStats).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="space-y-12">
      <section className="text-center">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
          Your code, <span className="text-orange-400">roasted</span> by a senior dev.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-zinc-400">
          Paste your code. Pick a language. Get a brutally honest, line-by-line PR
          review — bugs, complexity, bad practices, and a cleaner rewrite. No fluff.
        </p>
        <Link
          to="/roast"
          className="mt-8 inline-block rounded-lg bg-orange-500 px-6 py-3 text-lg font-semibold text-white shadow-lg shadow-orange-500/20 hover:bg-orange-400"
        >
          🔥 Roast my code
        </Link>
      </section>

      {error && (
        <p className="text-center text-sm text-red-400">Couldn’t load stats: {error}</p>
      )}

      {stats && (
        <section className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 text-center">
            <div className="text-5xl font-extrabold text-orange-400">
              {stats.total.toLocaleString()}
            </div>
            <div className="mt-2 text-sm uppercase tracking-wide text-zinc-500">
              Reviews delivered
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 md:col-span-2">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-400">
              Most reviewed languages
            </h2>
            {stats.languages.length === 0 ? (
              <p className="text-sm text-zinc-500">No reviews yet — be the first.</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={stats.languages}>
                  <XAxis
                    dataKey="language"
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                    axisLine={{ stroke: '#3f3f46' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                    axisLine={{ stroke: '#3f3f46' }}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#27272a' }}
                    contentStyle={{
                      background: '#18181b',
                      border: '1px solid #3f3f46',
                      borderRadius: 8,
                      color: '#fafafa',
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {stats.languages.map((_, i) => (
                      <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
