import '@fontsource/figtree/400.css';
import '@fontsource/figtree/600.css';
import '@fontsource/figtree/800.css';
import '@fontsource/shrikhand/400.css';
import { createRoot } from 'react-dom/client';
import './style.css';
import { App } from './ui/App';

createRoot(document.getElementById('app')!).render(<App />);
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
