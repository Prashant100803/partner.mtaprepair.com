import React from 'react';

export const PageLoader: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center" role="status" aria-label="Loading">
    <span className="w-9 h-9 rounded-full border-4 border-[#F9C935] border-t-transparent animate-spin" />
  </div>
);
