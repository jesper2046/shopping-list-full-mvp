let updateCallback: ((registration: ServiceWorkerRegistration) => void) | null = null;

export function registerSW(onUpdate?: (registration: ServiceWorkerRegistration) => void): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  if (onUpdate) {
    updateCallback = onUpdate;
  }

  navigator.serviceWorker.addEventListener('controllerchange', async () => {
    if (updateCallback && navigator.serviceWorker.controller) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        updateCallback(registration);
      }
    }
  });

  navigator.serviceWorker.register('/sw.js', { type: 'module' }).catch((err) => {
    console.warn('SW registration failed:', err);
  });
}

export async function promptUpdate(registration: ServiceWorkerRegistration): Promise<void> {
  if (registration.waiting) {
    registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    return;
  }
  if (registration.installing) {
    await new Promise<void>((resolve) => {
      const installing = registration.installing!;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed') {
          resolve();
        }
      });
    });
    const reg = await navigator.serviceWorker.getRegistration();
    reg?.waiting?.postMessage({ type: 'SKIP_WAITING' });
  }
}

export function onUpdateReady(callback: (registration: ServiceWorkerRegistration) => void): void {
  updateCallback = callback;
}