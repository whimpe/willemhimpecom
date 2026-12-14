import React, { useEffect, useState } from 'react';

const TOKEN_KEY = 'board-token';

function formatCount(value) {
  return Number(value || 0).toLocaleString('en-GB');
}

export const Board = () => {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || '');
  const [draft, setDraft] = useState('');
  const [payload, setPayload] = useState(null);
  const [error, setError] = useState('');
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;

    const load = async () => {
      setLoading(true);
      setError('');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const response = await fetch('/api/board', { headers });
      if (response.status === 401) {
        if (!ignore) {
          setPayload(null);
          setLocked(true);
          setError(token ? 'That token does not open the board.' : 'Enter the board token.');
          setLoading(false);
        }
        return;
      }
      if (!response.ok) {
        if (!ignore) {
          setPayload(null);
          setLocked(false);
          setError('The board could not load.');
          setLoading(false);
        }
        return;
      }
      const body = await response.json();
      if (!ignore) {
        setLocked(false);
        setPayload(body);
        setLoading(false);
      }
    };

    load().catch(() => {
      if (!ignore) {
        setLocked(false);
        setError('The board could not load.');
        setLoading(false);
      }
    });

    return () => {
      ignore = true;
    };
  }, [token]);

  const unlock = (event) => {
    event.preventDefault();
    sessionStorage.setItem(TOKEN_KEY, draft);
    setToken(draft);
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="border-b border-white/10">
        <div className="max-w-5xl mx-auto px-6 py-6 flex items-center justify-between">
          <a href="/" className="text-sm text-gray-400 hover:text-white">Willem Himpe</a>
          <p className="text-xs uppercase tracking-[0.2em] text-gray-500">Board</p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12 space-y-12">
        <section className="space-y-3">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight">How far, and from where.</h1>
          <p className="text-gray-400 text-lg max-w-2xl">
            Relivo’s 2027 mark is €10K MRR. Under it, each social channel is matched to the website it actually reached.
          </p>
        </section>

        {loading && <p className="text-gray-500">Loading the last 30 days.</p>}
        {error && !payload && !locked && <p className="text-gray-300">{error}</p>}
        {locked && !payload && (
          <form onSubmit={unlock} className="max-w-md space-y-4">
            <p className="text-gray-300">{error}</p>
            <input
              type="password"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Board token"
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 outline-none"
            />
            <button type="submit" className="bg-white text-black rounded-full px-5 py-2 text-sm font-medium">
              Open
            </button>
          </form>
        )}

        {payload && (
          <>
            <section className="grid gap-3 sm:grid-cols-2">
              {payload.goals.map((goal) => (
                <article key={goal.id} className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
                  <p className="text-xs uppercase tracking-[0.16em] text-gray-500">{goal.horizon}</p>
                  <h2 className="mt-2 text-xl font-semibold">{goal.label}</h2>
                  <p className="mt-3 text-white">{goal.targetLabel}</p>
                  <p className="mt-2 text-sm text-gray-400">{goal.measure}</p>
                </article>
              ))}
            </section>

            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">Social, matched to the site</h2>
                  <p className="text-sm text-gray-500 mt-1">
                    {payload.connection.rangeLabel}. {payload.connection.note}
                  </p>
                </div>
                <p className="text-xs uppercase tracking-[0.16em] text-gray-500">{payload.connection.source}</p>
              </div>

              <div className="rounded-3xl border border-white/15 bg-white text-black p-5">
                <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">Where to improve</p>
                <p className="mt-2 text-lg font-medium leading-snug">{payload.connection.improve}</p>
              </div>

              <div className="overflow-x-auto rounded-3xl border border-white/10">
                <table className="w-full text-sm">
                  <thead className="text-left text-gray-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Channel</th>
                      <th className="px-4 py-3 font-medium">Marketing</th>
                      <th className="px-4 py-3 font-medium">Product</th>
                      {payload.connection.includesPersonal && (
                        <th className="px-4 py-3 font-medium">This site</th>
                      )}
                      <th className="px-4 py-3 font-medium">Demos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payload.connection.rows.map((row) => (
                      <tr key={row.id} className="border-t border-white/10">
                        <td className="px-4 py-3">{row.label}</td>
                        <td className="px-4 py-3 tabular-nums">{formatCount(row.marketing)}</td>
                        <td className="px-4 py-3 tabular-nums">{formatCount(row.product)}</td>
                        {payload.connection.includesPersonal && (
                          <td className="px-4 py-3 tabular-nums">{formatCount(row.personal)}</td>
                        )}
                        <td className="px-4 py-3 tabular-nums">{formatCount(row.demos)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-sm text-gray-500">
                Marketing is relivo.io. Product is events.relivo.app. Visits that start on a Relivo host are left out.
                {payload.connection.includesPersonal
                  ? ' This site is willemhimpe.com, from the same PostHog project.'
                  : ' This read does not include willemhimpe.com.'}
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-2xl font-semibold tracking-tight">Who you work with</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {payload.agents.map((lane) => (
                  <article key={lane.id} className="rounded-3xl border border-white/10 p-5">
                    <h3 className="font-medium">{lane.label}</h3>
                    <p className="mt-1 text-sm text-gray-400">{lane.use}</p>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
};
