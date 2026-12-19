export function registerServiceWorker(onReady?: () => void): void {
  if (!import.meta.env.PROD) {
    return;
  }
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return;
  }
  if (!('serviceWorker' in navigator)) {
    return;
  }

  let notified = false;
  const notifyOnce = () => {
    if (notified) return;
    notified = true;
    onReady?.();
  };

  const register = () => {
    try {
      const hadController = navigator.serviceWorker.controller !== null;
      void navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .then((registration) => {
          registration.addEventListener('updatefound', () => {
            const worker = registration.installing;
            if (!worker) return;
            worker.addEventListener('statechange', () => {
              if (worker.state === 'activated' && !hadController) {
                notifyOnce();
              }
            });
          });
        })
        .catch(() => {
          // Swallow registration errors so offline setup never breaks the app.
        });
    } catch {
      // Swallow synchronous errors (e.g. restricted contexts).
    }
  };

  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
}
