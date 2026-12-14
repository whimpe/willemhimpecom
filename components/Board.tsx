import React, { useEffect, useState } from 'react';

function formatCount(value) {
  return Number(value || 0).toLocaleString('en-GB');
}

function bytesToBase64url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function base64urlToBytes(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function credentialToJSON(credential) {
  const response = credential.response;
  return {
    id: credential.id,
    rawId: bytesToBase64url(credential.rawId),
    type: credential.type,
    authenticatorAttachment: credential.authenticatorAttachment,
    clientExtensionResults: credential.getClientExtensionResults(),
    response: {
      clientDataJSON: bytesToBase64url(response.clientDataJSON),
      authenticatorData: response.authenticatorData ? bytesToBase64url(response.authenticatorData) : undefined,
      signature: response.signature ? bytesToBase64url(response.signature) : undefined,
      userHandle: response.userHandle ? bytesToBase64url(response.userHandle) : undefined,
      attestationObject: response.attestationObject ? bytesToBase64url(response.attestationObject) : undefined,
    },
  };
}

export const Board = () => {
  const [draft, setDraft] = useState('');
  const [payload, setPayload] = useState(null);
  const [error, setError] = useState('');
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [passkey, setPasskey] = useState(false);
  const [faceIdReady, setFaceIdReady] = useState(false);

  const acceptBoard = (body) => {
    setPasskey(Boolean(body.passkey));
    setLocked(false);
    setPayload(body);
    setError('');
  };

  useEffect(() => {
    let ignore = false;
    if (window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable) {
      window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        .then((ready) => {
          if (!ignore) setFaceIdReady(Boolean(ready));
        })
        .catch(() => {});
    }

    fetch('/api/build-agents', { credentials: 'include' })
      .then(async (response) => {
        if (ignore) return;
        if (response.status === 401) {
          const body = await response.json().catch(() => ({}));
          setPasskey(Boolean(body.passkey));
          setPayload(null);
          setLocked(true);
          setError('');
          setLoading(false);
          return;
        }
        if (!response.ok) {
          setPayload(null);
          setLocked(false);
          setError('The board could not load.');
          setLoading(false);
          return;
        }
        acceptBoard(await response.json());
        setLoading(false);
      })
      .catch(() => {
        if (!ignore) {
          setLocked(false);
          setError('The board could not load.');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const unlock = async (event) => {
    event.preventDefault();
    setError('');
    const response = await fetch('/api/build-agents/unlock', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: draft }),
    });
    if (response.status === 401) {
      setError('That password does not open this page.');
      return;
    }
    if (!response.ok) {
      setError('The board could not load.');
      return;
    }
    acceptBoard(await response.json());
  };

  const useFaceId = async () => {
    setError('');
    try {
      if (!window.PublicKeyCredential) {
        setError('This browser cannot use Face ID. Use the password.');
        return;
      }
      const optionsResponse = await fetch('/api/build-agents/passkey/login/options', {
        method: 'POST',
        credentials: 'include',
      });
      if (optionsResponse.status === 404) {
        setError('Face ID is not saved on this device yet. Open it with the password, then turn Face ID on.');
        return;
      }
      if (!optionsResponse.ok) {
        setError('Face ID could not start.');
        return;
      }
      const options = await optionsResponse.json();
      const credential = await navigator.credentials.get({
        publicKey: {
          ...options,
          challenge: base64urlToBytes(options.challenge),
          allowCredentials: (options.allowCredentials || []).map((item) => ({
            ...item,
            id: base64urlToBytes(item.id),
          })),
        },
      });
      const verify = await fetch('/api/build-agents/passkey/login/verify', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentialToJSON(credential)),
      });
      if (!verify.ok) {
        setError('Face ID did not open this page.');
        return;
      }
      acceptBoard(await verify.json());
    } catch (err) {
      setError(err?.name === 'NotAllowedError' ? 'Face ID was cancelled.' : 'Face ID could not finish.');
    }
  };

  const saveFaceId = async () => {
    setError('');
    try {
      const optionsResponse = await fetch('/api/build-agents/passkey/register/options', {
        method: 'POST',
        credentials: 'include',
      });
      if (!optionsResponse.ok) {
        setError('Face ID could not be saved.');
        return;
      }
      const options = await optionsResponse.json();
      const credential = await navigator.credentials.create({
        publicKey: {
          ...options,
          challenge: base64urlToBytes(options.challenge),
          user: { ...options.user, id: base64urlToBytes(options.user.id) },
          excludeCredentials: (options.excludeCredentials || []).map((item) => ({
            ...item,
            id: base64urlToBytes(item.id),
          })),
        },
      });
      const verify = await fetch('/api/build-agents/passkey/register/verify', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentialToJSON(credential)),
      });
      if (!verify.ok) {
        setError('Face ID was not saved.');
        return;
      }
      setPasskey(true);
    } catch (err) {
      setError(err?.name === 'NotAllowedError' ? 'Face ID was cancelled.' : 'Face ID could not be saved.');
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="border-b border-white/10">
        <div className="max-w-5xl mx-auto px-6 py-6 flex items-center justify-between">
          <a href="/" className="text-sm text-gray-400 hover:text-white">Willem Himpe</a>
          <p className="text-xs uppercase tracking-[0.2em] text-gray-500">Build</p>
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
            <p className="text-gray-300">Password, or Face ID on this device.</p>
            {error && <p className="text-sm text-gray-400">{error}</p>}
            <input
              type="password"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Password"
              autoComplete="current-password"
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 outline-none"
            />
            <div className="flex flex-wrap gap-3">
              <button type="submit" className="bg-white text-black rounded-full px-5 py-2 text-sm font-medium">
                Open with password
              </button>
              <button
                type="button"
                onClick={useFaceId}
                className="rounded-full border border-white/15 px-5 py-2 text-sm font-medium"
              >
                Open with Face ID
              </button>
            </div>
          </form>
        )}
        {payload && error && <p className="text-sm text-gray-400">{error}</p>}
        {payload && !passkey && faceIdReady && (
          <button
            type="button"
            onClick={saveFaceId}
            className="rounded-full border border-white/15 px-5 py-2 text-sm"
          >
            Turn on Face ID for this device
          </button>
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
