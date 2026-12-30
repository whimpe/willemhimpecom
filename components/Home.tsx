import React from 'react';
import { Newsletter } from './Newsletter';

const expectations = [
  { label: 'Videos', detail: 'When they are out' },
  { label: 'Essays', detail: 'Short notes' },
  { label: 'Work', detail: 'Things that work with me' },
];

export const Home: React.FC = () => {
  return (
    <div className="min-h-screen bg-black text-white">
      <main className="mx-auto flex w-full max-w-[36rem] flex-col items-center px-6 pb-10 pt-16 md:pt-20">
        <p className="text-sm text-white/55">Willem Himpe</p>

        <h1 className="mt-8 text-center text-[2.4rem] font-semibold leading-[1.02] tracking-tight md:text-5xl">
          Hey,
          <br />
          I build Relivo
          <br />
          and host a podcast.
        </h1>

        <p className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-white/70">
          <a href="https://youtube.com/@willemhimpe" target="_blank" rel="noopener noreferrer" className="rounded-full bg-white/10 px-3 py-1.5 hover:bg-white/15">
            YouTube
          </a>
          <a href="https://www.linkedin.com/in/willem-himpe" target="_blank" rel="noopener noreferrer" className="rounded-full bg-white/10 px-3 py-1.5 hover:bg-white/15">
            LinkedIn
          </a>
          <a href="https://x.com/willem_himpe" target="_blank" rel="noopener noreferrer" className="rounded-full bg-white/10 px-3 py-1.5 hover:bg-white/15">
            X
          </a>
        </p>

        <p className="mt-7 max-w-md text-center text-[15px] leading-7 text-white/60">
          I founded <span className="text-white">Relivo</span> to get event photos to the people in them.
          With Louis Debaere I host the <span className="text-white">Unquestioned Podcast</span>.
          I share short notes on what I learn while building and selling.
        </p>

        <section className="mt-10 w-full overflow-hidden rounded-[1.75rem] bg-[#141414]">
          <figure>
            <img
              src="/profile.jpeg"
              alt="Willem Himpe"
              className="aspect-[16/10] w-full object-cover object-[center_18%]"
            />
            <figcaption className="px-5 py-3 text-center text-xs text-white/45">
              Founder of Relivo. Host of Unquestioned.
            </figcaption>
          </figure>

          <div className="px-5 pb-5 pt-2">
            <p className="text-[11px] uppercase tracking-[0.22em] text-white/35">What to expect</p>
            <ul className="mt-4 space-y-3">
              {expectations.map((item) => (
                <li key={item.label} className="flex items-baseline gap-3 text-[13px] uppercase tracking-[0.14em]">
                  <span className="font-medium text-white">{item.label}</span>
                  <span className="text-white/35">{item.detail}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5">
              <Newsletter />
            </div>
          </div>
        </section>
      </main>

      <footer className="px-6 pb-8 text-center text-xs text-white/30">
        © {new Date().getFullYear()} Willem Himpe
      </footer>
    </div>
  );
};
