import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerServiceWorker } from '@/lib/registerServiceWorker';
import { useToastStore } from '@/store/toastStore';
import './index.css';
import App from './App.tsx';

registerServiceWorker(() => {
  useToastStore.getState().pushToast('info', 'Ready to work offline.');
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
