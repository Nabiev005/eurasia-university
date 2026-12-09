import { TOKEN_KEY } from '../services/api';

/**
 * Браузерде чыккан күтүлбөгөн каталарды серверге жөнөтөт (админ «Каталар» бөлүмүнөн көрөт).
 * Бир беттеги каталардын саны чектелген, бирдей каталар кайталанбайт.
 */
const MAX_PER_PAGE = 5;
const sent = new Set<string>();
const IGNORE = [/ResizeObserver loop/i, /^Script error\.?$/i, /Non-Error promise rejection/i];

/** Жаңы версия чыккандан кийин эски JS бөлүгү табылбаса — барак бир жолу жаңыланат. */
const CHUNK_ERROR = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;

function report(message: string, stack?: string) {
  if (!message || IGNORE.some((re) => re.test(message))) return;
  if (CHUNK_ERROR.test(message) && !sessionStorage.getItem('eiu_chunk_reload')) {
    sessionStorage.setItem('eiu_chunk_reload', '1');
    window.location.reload();
    return;
  }
  const key = message.slice(0, 200);
  if (sent.has(key) || sent.size >= MAX_PER_PAGE) return;
  sent.add(key);
  const token = localStorage.getItem(TOKEN_KEY);
  void fetch(`${import.meta.env.VITE_API_URL || '/api'}/public/client-errors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify({ message: message.slice(0, 1000), stack: stack?.slice(0, 8000), path: window.location.pathname.slice(0, 500) }),
    keepalive: true,
  }).catch(() => undefined);
}

export function initMonitoring() {
  window.addEventListener('error', (e) => report(e.message, e.error instanceof Error ? e.error.stack : undefined));
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    report(r instanceof Error ? r.message : String(r), r instanceof Error ? r.stack : undefined);
  });
  // Ийгиликтүү жүктөлсө, кийинки жолу кайра жаңылоого уруксат
  window.addEventListener('load', () => window.setTimeout(() => sessionStorage.removeItem('eiu_chunk_reload'), 10_000));
}

/** PWA: service worker'ди каттоо (өндүрүштө гана). */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}

/** Чыгып кеткенде жеке маалыматтын кэшин тазалоо (бөлүшүлгөн компьютерлер үчүн). */
export function clearPrivateCache() {
  navigator.serviceWorker?.controller?.postMessage('logout');
  if ('caches' in window) void caches.delete('eiu-api').catch(() => undefined);
}
