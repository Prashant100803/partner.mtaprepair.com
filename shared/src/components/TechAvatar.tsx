import React from 'react';
import { mediaUrl } from '@shared/config/runtime';

/** Technician photo, or their initials on the brand colour when no real photo has been uploaded. */
export const TechAvatar: React.FC<{ name?: string | null; src?: string | null; className?: string }> = ({ name, src, className = '' }) => {
  if (src) return <img src={mediaUrl(src)} alt={name || 'Technician'} className={`object-cover ${className}`} />;
  const initials = String(name || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || '?';
  return (
    <div role="img" aria-label={name || 'Technician'} className={`flex items-center justify-center bg-[#F9C935] text-black font-black ${className}`}>
      {initials}
    </div>
  );
};
