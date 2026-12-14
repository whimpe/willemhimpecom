
import React from 'react';
import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Relivo } from './components/Relivo';
import { Podcast } from './components/Podcast';
import { Contact } from './components/Contact';
import { Board } from './components/Board';
import { VisitBeacon } from './components/VisitBeacon';

function App() {
  const isBoard = window.location.pathname === '/board' || window.location.pathname === '/board/';

  if (isBoard) {
    return <Board />;
  }

  return (
    <div className="min-h-screen bg-black text-white selection:bg-white/20 selection:text-white">
      <VisitBeacon />
      <Navigation />
      <main>
        <Hero />
        <About />
        <Relivo />
        <Podcast />
        <Contact />
      </main>
    </div>
  );
}

export default App;
