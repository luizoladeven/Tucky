import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './hooks/usePWAInstall';

// Canonical domain redirect to ensure same-origin requests on production
if (typeof window !== 'undefined' && window.location.hostname === 'tucky.online') {
  window.location.replace(`https://www.tucky.online${window.location.pathname}${window.location.search}${window.location.hash}`);
}

// Register Service Worker for PWA compliance and offline support
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});
        console.log('[PWA] Service Worker registered with scope:', reg.scope);
      })
      .catch((err) => {
        console.warn('[PWA] Service Worker registration failed:', err);
      });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
