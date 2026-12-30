import React from 'react';
import { Home } from './components/Home';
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

  return <Home />;
}

export default App;
