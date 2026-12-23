// Browser error monitoring.
// Always: uncaught errors and failed promises are reported to our own API (/api/monitoring/client-error),
//         where they are redacted, grouped and shown in Admin -> System Health.
// Optional: when VITE_SENTRY_DSN is set at build time, errors also go to Sentry (loaded on demand,
//           so the main bundle stays the same size when Sentry isn't used).

import { API_BASE } from '@shared/config/runtime';

const MAX_REPORTS_PER_PAGE = 15;
let reportsSent = 0;
const seen = new Map<string, number>();
// Type-only import: Sentry code is only downloaded when a DSN is configured
let sentry: { captureException: typeof import('@sentry/react').captureException } | null = null;

const IGNORED = [/ResizeObserver loop/i, /^Script error\.?$/i, /extension:\/\//i, /AbortError/i];

function send(kind: 'error' | 'unhandledrejection' | 'react', message: string, stack?: string) {
  if (!message || IGNORED.some((re) => re.test(message))) return;
  const key = `${kind}:${message}`;
  const n = (seen.get(key) || 0) + 1;
  seen.set(key, n);
  if (n > 3 || reportsSent >= MAX_REPORTS_PER_PAGE) return; // no floods from a loop
  reportsSent += 1;
  const body = JSON.stringify({
    kind,
    message: message.slice(0, 500),
    stack: (stack || '').slice(0, 4000),
    url: window.location.origin + window.location.pathname // never the query string (may hold tokens)
  });
  try {
    fetch(`${API_BASE}/monitoring/client-error`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch { /* reporting must never break the page */ }
}

/** Report an error caught by application code (e.g. a React error boundary). */
export function reportError(error: unknown, context?: { componentStack?: string }) {
  const err = error instanceof Error ? error : new Error(String(error));
  send('react', err.message, `${err.stack || ''}${context?.componentStack ? `\nComponent stack:${context.componentStack}` : ''}`);
  sentry?.captureException(err, context?.componentStack ? { extra: { componentStack: context.componentStack } } : undefined);
}

export function initMonitoring() {
  window.addEventListener('error', (event) => {
    // Resource load failures (images etc.) have no error object - skip them
    if (!event.error && !event.message) return;
    send('error', event.message || String(event.error), event.error?.stack);
  });
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    send('unhandledrejection', reason instanceof Error ? reason.message : String(reason), reason instanceof Error ? reason.stack : '');
  });

  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (dsn) {
    // Destructured so the bundler only includes what is used
    import('@sentry/react').then(({ init, captureException }) => {
      init({
        dsn,
        environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
        tracesSampleRate: 0,
        // Navigation/fetch breadcrumbs can contain reset tokens or emails in query strings - strip them
        beforeBreadcrumb(crumb) {
          const d = crumb.data as Record<string, unknown> | undefined;
          if (d) for (const k of ['url', 'from', 'to']) if (typeof d[k] === 'string') d[k] = (d[k] as string).split(/[?#]/)[0];
          return crumb;
        },
        beforeSend(event) {
          if (event.request?.url) event.request.url = event.request.url.split(/[?#]/)[0];
          delete event.user;
          return event;
        }
      });
      sentry = { captureException };
    }).catch(() => { /* Sentry is optional */ });
  }
}
