import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../studio/ui/diagrams/diagrams.js';
import '../studio/preview/score.js';
import '../studio/preview/instruments.js';
import '../studio/preview/effects.js';
import '../studio/preview/audio-map.js';
import '../studio/preview/audio.js';
import '../studio/preview/glove.js';
import '../studio/preview/calculator.js';
import './styles/app.css';
import './styles/studio.css';
import '../studio/preview/glove.css';
import { App } from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
