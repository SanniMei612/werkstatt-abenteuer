import { createRoot } from 'react-dom/client';
import App from './App';
import ErrorBoundary from './ErrorBoundary';
import './styles.css';
import { IS_DEMO } from './edition';

if (IS_DEMO) document.title = 'Werkstatt-Abenteuer – Testversion für Lehrkräfte';

createRoot(document.getElementById('root')!).render(<ErrorBoundary><App /></ErrorBoundary>);

// Offline-Nutzung (PWA) – nur in der fertigen Version und über https/localhost
if (import.meta.env.PROD && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
