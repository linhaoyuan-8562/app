import { Capacitor } from '@capacitor/core';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './style.css';

createRoot(document.getElementById('root')!).render(<App />);

if (import.meta.env.PROD && !Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
  const notify = (detail: string) => window.dispatchEvent(new CustomEvent('mathlab-worker', { detail }));
  const startWorker = async () => {
    try {
      const worker = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      const watch = () => worker.installing?.addEventListener('statechange', event => {
        const installing = event.target as ServiceWorker;
        if (installing.state === 'redundant') notify('离线资源尚未更新，请联网后重新打开。');
      });
      worker.addEventListener('updatefound', watch);
      watch();
      let controlled = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (controlled) window.location.reload();
        controlled = true;
      });
      await navigator.serviceWorker.ready;
      document.documentElement.dataset.offlineReady = 'true';
    } catch {
      notify('当前浏览器无法启用离线缓存。');
    }
  };
  if (document.readyState === 'complete') void startWorker();
  else window.addEventListener('load', startWorker, { once: true });
}
