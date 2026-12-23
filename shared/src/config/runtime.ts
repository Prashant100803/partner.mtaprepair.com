// Where the API and the other MTap sites live. No domain is written in the code.
//
// API:   VITE_API_URL (build time), e.g. https://api.example.com. Empty = same address as this site.
// Sites: ADMIN_URL / PARTNER_URL / APP_URL in server/.env. The server embeds them in the page; a page
//        hosted elsewhere (or the Vite dev server) reads them from GET /api/sites.
//        With no separate addresses configured everything runs on one domain: /admin and /technician.
import { useEffect, useState } from 'react';

declare const __MTAP_APP__: SiteName; // set by shared/vite.base.ts

export type SiteName = 'storefront' | 'admin' | 'partner';
export type Sites = Record<SiteName, string>;

export const APP_NAME: SiteName = __MTAP_APP__;

export const API_ORIGIN = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '').replace(/\/api$/, '');
export const API_BASE = `${API_ORIGIN}/api`;
/** Customer session cookie: also sent when the API has its own address */
export const API_CREDENTIALS: RequestCredentials = API_ORIGIN ? 'include' : 'same-origin';
/** Socket.IO address */
export const SOCKET_URL = API_ORIGIN || window.location.origin;

const DEV_PORTS: Record<SiteName, number> = { storefront: 5173, admin: 5174, partner: 5175 };
const SINGLE_DOMAIN: Sites = { storefront: '/', admin: '/admin', partner: '/technician' };

function normalise(s?: Partial<Sites> | null): Sites {
  const pick = (name: SiteName) => (s?.[name] || '').replace(/\/+$/, '') ||
    (import.meta.env.DEV ? `${window.location.protocol}//${window.location.hostname}:${DEV_PORTS[name]}` : SINGLE_DOMAIN[name]);
  return { storefront: pick('storefront'), admin: pick('admin'), partner: pick('partner') };
}

const fromBoot = (window as unknown as { __MTAP_BOOT__?: { sites?: Partial<Sites> } }).__MTAP_BOOT__?.sites;
let sites = normalise(fromBoot);
let loaded = !!fromBoot || import.meta.env.DEV;
let pending: Promise<Sites> | null = null;

export function loadSites(): Promise<Sites> {
  if (loaded) return Promise.resolve(sites);
  if (!pending) {
    pending = fetch(`${API_BASE}/sites`)
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => { if (s) { sites = normalise(s); loaded = true; } return sites; })
      .catch(() => sites)
      .finally(() => { pending = null; }); // a failed lookup is retried by the next caller
  }
  return pending;
}

/** Address of a page on one of the MTap sites, e.g. siteUrl('storefront', '/track-repair') */
export function siteUrl(name: SiteName, path = ''): string {
  const base = sites[name];
  return base === '/' ? path || '/' : `${base}${path}`;
}

/** Origin of another MTap site (used to check messages between the admin theme preview and the storefront) */
export const siteOrigin = (name: SiteName) => new URL(siteUrl(name), window.location.href).origin;

/** Re-renders once the addresses are known */
export function useSites() {
  const [, setReady] = useState(loaded);
  useEffect(() => {
    let alive = true;
    loadSites().then(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, []);
  return siteUrl;
}

/**
 * Address for a stored image/video. The database keeps short paths: /uploads/... files come from the API,
 * other paths (e.g. /assets/brands/apple.svg, /images/...) are part of the storefront.
 */
export function mediaUrl(path: string): string;
export function mediaUrl(path?: string | null): string | undefined;
export function mediaUrl(path?: string | null): string | undefined {
  if (!path || !path.startsWith('/') || path.startsWith('//')) return path || undefined;
  if (path.startsWith('/uploads/')) return `${API_ORIGIN}${path}`;
  return APP_NAME === 'storefront' ? path : siteUrl('storefront', path);
}
