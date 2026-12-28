/** Only in a production build: in development it would answer with screens of an older build. */
export function registerOfflineWorker(): void {
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
  // A browser that refuses it only goes without the offline screen.
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
