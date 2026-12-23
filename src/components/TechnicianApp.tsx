import React from 'react';
import { TechnicianAuthProvider, useTechnicianAuth } from '../context/TechnicianAuthContext';
import { TechnicianLogin } from './TechnicianLogin';
import { TechnicianDashboard } from './TechnicianDashboard';
import { RefreshCw } from 'lucide-react';

const TechnicianAppContent: React.FC<{ onBackToHome?: () => void }> = ({ onBackToHome }) => {
  const { technician, loading } = useTechnicianAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F5] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-[#F9C935] animate-spin" />
          <span className="text-xs font-bold text-slate-600">Loading MTap Field Terminal...</span>
        </div>
      </div>
    );
  }

  if (!technician) {
    return <TechnicianLogin onBackToHome={onBackToHome} />;
  }

  return <TechnicianDashboard onBackToHome={onBackToHome} />;
};

export const TechnicianApp: React.FC<{ onBackToHome?: () => void }> = ({ onBackToHome }) => {
  return (
    <TechnicianAuthProvider>
      <TechnicianAppContent onBackToHome={onBackToHome} />
    </TechnicianAuthProvider>
  );
};
