import React from 'react';
import { MapPin, Clock } from 'lucide-react';

// Shown in place of the live map while ENABLE_LIVE_TRACKING is off (see utils/features.ts).
// Pure markup: no map library, no tiles, no location requests.
export const LiveTrackingComingSoon: React.FC<{ note?: string; className?: string }> = ({ note, className = '' }) => (
  <div
    role="status"
    data-testid="live-tracking-coming-soon"
    className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 text-center shadow-sm ${className}`}
  >
    <div className="absolute inset-0 opacity-[0.06] pointer-events-none" aria-hidden="true"
      style={{ backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
    <div className="relative mx-auto max-w-md space-y-4">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-[#F9C935] text-black flex items-center justify-center shadow-md">
        <MapPin className="w-7 h-7" aria-hidden="true" />
      </div>
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black text-[#F9C935] text-[10px] font-extrabold uppercase tracking-wider">
        <Clock className="w-3 h-3" aria-hidden="true" /> Under Development
      </span>
      <h3 className="text-xl sm:text-2xl font-black tracking-tight text-black">Live Tracking Coming Soon</h3>
      <p className="text-sm text-slate-600 leading-relaxed">
        We are working on bringing you real-time technician tracking. This feature will be available soon.
      </p>
      {note && <p className="text-xs text-slate-500 font-medium">{note}</p>}
    </div>
  </div>
);
