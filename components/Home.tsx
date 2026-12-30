import React from 'react';
import { Newsletter } from './Newsletter';

export const Home: React.FC = () => {
  return (
    <div className="min-h-screen bg-black text-white">
      <main className="mx-auto flex w-full max-w-[32rem] flex-col items-center px-6 pb-10 pt-20 md:pt-28">
        <p className="text-sm text-white/55">Willem Himpe</p>

        <h1 className="mt-8 text-center text-4xl font-semibold leading-[1.05] tracking-tight md:text-5xl">
          A newsletter,
          <br />
          every two weeks.
        </h1>

        <p className="mt-6 max-w-md text-center text-[15px] leading-7 text-white/60">
          Short notes on Relivo, the Unquestioned Podcast, and what I am learning while building and selling.
        </p>

        <section className="mt-10 w-full rounded-[1.75rem] bg-[#141414] p-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-white/35">Newsletter</p>
          <p className="mt-3 text-sm leading-6 text-white/70">
            One email every two weeks. Videos, short essays, and short summaries of things that work with me.
          </p>
          <div className="mt-5">
            <Newsletter />
          </div>
        </section>
      </main>

      <footer className="px-6 pb-8 text-center text-xs text-white/30">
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
        </p>
      </footer>
    </div>
  );
};
