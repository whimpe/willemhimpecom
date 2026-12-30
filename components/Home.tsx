import React from 'react';
import { Newsletter } from './Newsletter';
import { Podcast } from './Podcast';
import { newsletterIssues } from '../content/newsletters';

const expectations = [
  { label: 'Videos', detail: 'New podcast episodes' },
  { label: 'Essays', detail: 'Short notes on building' },
  { label: 'Work', detail: 'What works with me' },
];

const workNotes = [
  {
    title: 'Relivo',
    summary:
      'AI delivers event photos to each guest. Organizers get a gallery people actually open, download, and share.',
    href: 'https://relivo.io',
  },
  {
    title: 'Unquestioned Podcast',
    summary:
      'Louis Debaere and I talk with people building companies, about what worked, what failed, and what they would do again.',
    href: '#videos',
  },
  {
    title: 'Working together',
    summary:
      'If you want to talk about Relivo, the podcast, or a project, write to me. I keep the first conversation short and concrete.',
    href: 'mailto:willem@relivo.io',
  },
];

export const Home: React.FC = () => {
  return (
    <div className="min-h-screen bg-black text-white">
      <header className="px-6 pt-10 text-center">
        <a href="#top" className="text-sm text-white/70 hover:text-white">
          Willem Himpe
        </a>
      </header>

      <main id="top" className="mx-auto flex w-full max-w-xl flex-col items-center px-6 pb-16 pt-12">
        <h1 className="text-center text-4xl font-semibold leading-[1.05] tracking-tight md:text-5xl">
          Hey, I build Relivo
          <br />
          and host a podcast.
        </h1>

        <p className="mt-6 max-w-md text-center text-[15px] leading-7 text-white/65">
          I founded <span className="text-white">Relivo</span> to get event photos to the people in them.
          With Louis Debaere I host the <span className="text-white">Unquestioned Podcast</span>.
          I write short notes on what I am learning while building and selling.
        </p>

        <figure className="mt-10 w-full overflow-hidden rounded-[1.75rem] bg-white/5">
          <img
            src="/profile.jpeg"
            alt="Willem Himpe"
            className="aspect-[4/3] w-full object-cover object-[center_20%]"
          />
          <figcaption className="px-5 py-3 text-center text-xs text-white/45">
            Founder of Relivo. Host of Unquestioned.
          </figcaption>
        </figure>

        <section className="mt-6 w-full rounded-[1.75rem] border border-white/10 bg-white/[0.03] p-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-white/40">What to expect</p>
          <ul className="mt-4 space-y-3">
            {expectations.map((item) => (
              <li key={item.label} className="flex items-baseline justify-between gap-4 text-sm">
                <a href={`#${item.label.toLowerCase()}`} className="font-medium tracking-wide text-white">
                  {item.label}
                </a>
                <span className="text-right text-white/45">{item.detail}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5">
            <Newsletter />
          </div>
        </section>

        <section id="videos" className="mt-16 w-full scroll-mt-10">
          <h2 className="text-sm font-medium text-white">Videos</h2>
          <p className="mt-2 text-sm leading-6 text-white/50">
            Conversations from the Unquestioned Podcast. New episodes land here when they are out.
          </p>
          <div className="mt-5">
            <Podcast />
          </div>
        </section>

        <section id="essays" className="mt-16 w-full scroll-mt-10">
          <h2 className="text-sm font-medium text-white">Essays</h2>
          <p className="mt-2 text-sm leading-6 text-white/50">
            Short notes on Relivo, events, and building in public.
          </p>
          <ul className="mt-5 divide-y divide-white/10 border-y border-white/10">
            {newsletterIssues.map((issue) => (
              <li key={issue.id}>
                <a
                  href={issue.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block py-4 hover:text-white"
                >
                  <div className="flex items-baseline justify-between gap-4 text-xs text-white/40">
                    <span>{issue.dateLabel}</span>
                    <span>{issue.kind}</span>
                  </div>
                  <h3 className="mt-2 text-[15px] leading-6 text-white">{issue.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-white/50">{issue.summary}</p>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section id="work" className="mt-16 w-full scroll-mt-10">
          <h2 className="text-sm font-medium text-white">Work</h2>
          <p className="mt-2 text-sm leading-6 text-white/50">
            Short summaries of the things that work with me.
          </p>
          <ul className="mt-5 space-y-5">
            {workNotes.map((note) => (
              <li key={note.title}>
                <a
                  href={note.href}
                  target={note.href.startsWith('http') ? '_blank' : undefined}
                  rel={note.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="block"
                >
                  <h3 className="text-[15px] text-white">{note.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-white/50">{note.summary}</p>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="px-6 pb-10 text-center text-xs text-white/35">
        <p>© {new Date().getFullYear()} Willem Himpe</p>
        <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <a href="https://youtube.com/@willemhimpe" target="_blank" rel="noopener noreferrer" className="hover:text-white">
            YouTube
          </a>
          <a href="https://www.linkedin.com/in/willem-himpe" target="_blank" rel="noopener noreferrer" className="hover:text-white">
            LinkedIn
          </a>
          <a href="https://x.com/willem_himpe" target="_blank" rel="noopener noreferrer" className="hover:text-white">
            X
          </a>
          <a href="mailto:willem@relivo.io" className="hover:text-white">
            willem@relivo.io
          </a>
        </p>
      </footer>
    </div>
  );
};
