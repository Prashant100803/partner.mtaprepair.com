// Starts one MTap app: shared styles, brand font, error monitoring and the crash screen.
import React from 'react';
import ReactDOM from 'react-dom/client';
// Brand font served from our own domain (no third-party request before text can render)
import '@fontsource-variable/plus-jakarta-sans/wght.css';
import './styles/index.css';
import { initMonitoring } from '@shared/utils/monitoring';
import { RootErrorBoundary } from '@shared/components/RootErrorBoundary';

export function mount(app: React.ReactNode) {
  initMonitoring();
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <RootErrorBoundary>{app}</RootErrorBoundary>
    </React.StrictMode>
  );
}
