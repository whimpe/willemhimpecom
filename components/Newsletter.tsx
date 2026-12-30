import React, { useRef, useState } from 'react';

type FormState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'success' }
  | { status: 'error'; message: string };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const Newsletter: React.FC = () => {
  const [state, setState] = useState<FormState>({ status: 'idle' });
  const [emailError, setEmailError] = useState('');
  const submittingRef = useRef(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get('email') ?? '').trim();
    const hpConfirm = String(formData.get('hp_confirm') ?? '').trim();

    if (!EMAIL_REGEX.test(email)) {
      setEmailError('Please enter a valid email.');
      setState({ status: 'idle' });
      return;
    }

    setEmailError('');
    submittingRef.current = true;
    setState({ status: 'submitting' });

    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, hp_confirm: hpConfirm }),
      });

      if (!response.ok) {
        throw new Error('Request failed');
      }

      setState({ status: 'success' });
      form.reset();
    } catch {
      setState({
        status: 'error',
        message: 'Something went wrong. Email willem@relivo.io and I will add you.',
      });
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <section id="newsletter" className="scroll-mt-32 border-t border-white/10 bg-black py-24 md:py-32">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center px-6 text-center">
        <p className="text-[11px] uppercase tracking-[0.22em] text-white/35">Newsletter</p>
        <h2 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight text-white md:text-5xl">
          A newsletter,
          <br />
          every two weeks.
        </h2>
        <p className="mt-5 max-w-md text-[15px] leading-7 text-white/60">
          Short notes on Relivo, the Unquestioned Podcast, and what I am learning while building and selling.
        </p>

        <div className="mt-8 w-full rounded-[1.75rem] bg-[#141414] p-5 text-left">
          <p className="text-sm leading-6 text-white/70">
            One email every two weeks. Videos, short essays, and short summaries of things that work with me.
          </p>

          {state.status === 'success' ? (
            <p className="mt-5 text-sm leading-6 text-white/70">
              You are on the list. The next note arrives within two weeks.
            </p>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="relative mt-5">
              <label htmlFor="newsletter-email" className="sr-only">
                Email
              </label>
              <div className="flex gap-2">
                <input
                  id="newsletter-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  aria-invalid={Boolean(emailError)}
                  className="min-w-0 flex-1 rounded-full border border-white/10 bg-black px-4 py-2.5 text-base text-white placeholder:text-white/30 outline-none focus:border-white/30"
                />
                <button
                  type="submit"
                  disabled={state.status === 'submitting'}
                  className="rounded-full bg-white px-4 py-2.5 text-sm font-medium text-black disabled:opacity-60"
                >
                  {state.status === 'submitting' ? 'Sending' : 'Sign up'}
                </button>
              </div>
              <div className="absolute left-[-9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
                <label>
                  Confirm
                  <input type="text" name="hp_confirm" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              {emailError ? <p className="mt-2 text-sm text-red-400">{emailError}</p> : null}
              {state.status === 'error' ? <p className="mt-2 text-sm text-red-400">{state.message}</p> : null}
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
