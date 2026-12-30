
import React from 'react';
import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Relivo } from './components/Relivo';
import { Podcast } from './components/Podcast';
import { Newsletter } from './components/Newsletter';
import { Contact } from './components/Contact';
import { Board } from './components/Board';

function App() {
  const path = window.location.pathname.replace(/\/$/, '') || '/';

  if (path === '/board') {
    window.location.replace('/build-agents');
    return null;
  }

  if (path === '/build-agents') {
    return <Board />;
  }

  return (
    <div className="min-h-screen bg-black text-white selection:bg-white/20 selection:text-white">
      <Navigation />
      <main>
        <Hero />
        <About />
        <Relivo />
        <Podcast />
        <Newsletter />
        <Contact />
      </main>
    </div>
  );
}

export default App;
