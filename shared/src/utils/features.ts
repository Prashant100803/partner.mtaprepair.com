import { useEffect, useState } from 'react';
import { API_BASE } from '@shared/config/runtime';

// Feature flags decided by the server (ENABLE_LIVE_TRACKING in server/.env).
// Production pages get them embedded in the HTML (no request); otherwise they are fetched once
// from /api/features. Until known - or if the request fails - everything optional counts as off,
// so no map or GPS request is ever made by mistake.
export interface Features { liveTracking: boolean }

const OFF: Features = { liveTracking: false };
const fromBoot = (window as unknown as { __MTAP_BOOT__?: { features?: Partial<Features> } }).__MTAP_BOOT__?.features;
let current: Features | null = fromBoot ? { liveTracking: fromBoot.liveTracking === true } : null;
let pending: Promise<Features> | null = null;

export function loadFeatures(): Promise<Features> {
  if (current) return Promise.resolve(current);
  if (!pending) {
    pending = fetch(`${API_BASE}/features`)
      .then((r) => (r.ok ? r.json() : OFF))
      .catch(() => OFF)
      .then((f: Partial<Features>) => (current = { liveTracking: f?.liveTracking === true }));
  }
  return pending;
}

export function useFeatures(): Features & { ready: boolean } {
  const [features, setFeatures] = useState<Features | null>(current);
  useEffect(() => {
    if (features) return;
    let alive = true;
    loadFeatures().then((f) => { if (alive) setFeatures(f); });
    return () => { alive = false; };
  }, [features]);
  return { ...(features || OFF), ready: !!features };
}
