import React, { useRef, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { Reveal } from './ui/Reveal';
import { newsletterIssues } from '../content/newsletters';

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
    <section id="newsletter" className="py-32 bg-apple-dark border-t border-white/10 scroll-mt-32">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-16 items-start">
          <div>
            <Reveal>
              <div className="flex items-center gap-3 mb-4 text-white">
                <Mail size={20} />
                <span className="uppercase tracking-widest text-xs font-bold">Newsletter</span>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tight mb-6">
                Notes on building,
                <br />
                <span className="text-gray-500 italic">selling, and shipping.</span>
              </h2>
            </Reveal>
            <Reveal delay={0.2}>
              <p className="text-lg text-gray-400 font-light leading-relaxed max-w-xl">
                Occasional letters on Relivo, the Unquestioned Podcast, and what I am learning while building in public.
                Previous issues are listed here so you can catch up before you subscribe.
              </p>
            </Reveal>

            <Reveal delay={0.3} width="100%">
              <div className="mt-10 rounded-[2rem] border border-white/10 bg-white/5 p-6 md:p-8">
                {state.status === 'success' ? (
                  <div className="flex items-start gap-4">
                    <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black">
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-white">You are on the list.</h3>
                      <p className="mt-2 text-sm text-gray-400">
                        Thanks for subscribing. I will send the next issue to that inbox.
                      </p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="relative space-y-4">
                    <label htmlFor="newsletter-email" className="block text-sm font-medium text-white">
                      Email
                    </label>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        id="newsletter-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@company.com"
                        aria-invalid={Boolean(emailError)}
                        className="flex-1 rounded-full border border-white/10 bg-black/40 px-5 py-3 text-white placeholder:text-gray-500 outline-none focus:border-white/30"
                      />
                      <button
                        type="submit"
                        disabled={state.status === 'submitting'}
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-black hover:bg-gray-200 transition-colors disabled:opacity-70"
                      >
                        {state.status === 'submitting' ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            Subscribing
                          </>
                        ) : (
                          'Subscribe'
                        )}
                      </button>
                    </div>
                    <div className="absolute left-[-9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
                      <label>
                        Confirm
                        <input type="text" name="hp_confirm" tabIndex={-1} autoComplete="off" />
                      </label>
                    </div>
                    {emailError ? <p className="text-sm text-red-400">{emailError}</p> : null}
                    {state.status === 'error' ? (
                      <p className="text-sm text-red-400">{state.message}</p>
                    ) : (
                      <p className="text-xs text-gray-500">
                        One list. Unsubscribe any time by replying to an issue.
                      </p>
                    )}
                  </form>
                )}
              </div>
            </Reveal>
          </div>

          <div>
            <Reveal delay={0.15} width="100%">
              <div className="flex items-end justify-between gap-4 mb-6">
                <h3 className="text-2xl font-semibold text-white tracking-tight">Previous issues</h3>
                <span className="text-xs uppercase tracking-widest text-gray-500">
                  {newsletterIssues.length} published
                </span>
              </div>
            </Reveal>
            <div className="space-y-4">
              {newsletterIssues.map((issue, index) => (
                <Reveal key={issue.id} delay={0.2 + index * 0.05} width="100%">
                  <a
                    href={issue.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block rounded-[1.5rem] border border-white/10 bg-white/5 p-5 hover:border-white/20 hover:bg-white/10 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-4 text-[11px] uppercase tracking-widest text-gray-500">
                      <span>{issue.dateLabel}</span>
                      <span>{issue.kind}</span>
                    </div>
                    <h4 className="mt-3 text-lg font-semibold text-white leading-snug group-hover:text-white">
                      {issue.title}
                    </h4>
                    <p className="mt-2 text-sm text-gray-400 leading-relaxed">{issue.summary}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm text-white">
                      Read issue
                      <ArrowUpRight size={16} />
                    </span>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
