import React from 'react';
import { Reveal } from './ui/Reveal';

const done = [
  'Founded Relivo and built it so guests receive the photos they are in.',
  'Sold low-code software to companies across the Benelux at Mendix.',
  'Built and pitched Relivo through startup accelerators.',
  'Studied business engineering and data analytics in Ghent, and played college tennis in the United States.',
  'Host the Unquestioned Podcast with Louis Debaere.',
];

export const About: React.FC = () => {
  return (
    <section id="about" className="scroll-mt-32 bg-black py-24 md:py-32">
      <div className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-12 px-6 md:grid-cols-[1.1fr_0.9fr] md:gap-16 md:px-12">
        <div>
          <Reveal>
            <p className="text-sm uppercase tracking-[0.18em] text-white/40">About</p>
          </Reveal>

          <Reveal delay={0.1}>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white md:text-5xl">
              Who I am
            </h2>
          </Reveal>
          <Reveal delay={0.15}>
            <p className="mt-5 max-w-xl text-lg leading-8 text-white/65">
              I am Willem Himpe. I founded Relivo, I sell software at Mendix, and I host the Unquestioned Podcast.
            </p>
          </Reveal>

          <Reveal delay={0.2}>
            <h3 className="mt-12 text-2xl font-semibold tracking-tight text-white">What I have done</h3>
          </Reveal>
          <ul className="mt-5 space-y-3">
            {done.map((item) => (
              <li key={item} className="max-w-xl text-base leading-7 text-white/65">
                {item}
              </li>
            ))}
          </ul>

          <Reveal delay={0.25}>
            <h3 className="mt-12 text-2xl font-semibold tracking-tight text-white">My goal</h3>
            <p className="mt-4 max-w-xl text-lg leading-8 text-white">
              Personalize the event experience to the max.
            </p>
          </Reveal>
        </div>

        <Reveal direction="right" width="100%">
          <img
            src="/profile.jpeg"
            alt="Willem Himpe"
            className="aspect-[4/5] w-full rounded-[1.75rem] object-cover object-[center_18%]"
          />
        </Reveal>
      </div>
    </section>
  );
};
