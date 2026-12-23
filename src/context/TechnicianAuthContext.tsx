import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';
import { Technician } from '@shared/types';

interface TechnicianAuthContextType {
  technician: Technician | null;
  token: string | null;
  loading: boolean;
  login: (identifier: string, pass: string) => Promise<void>;
  logout: () => void;
  updateAvailability: (status: 'Available' | 'On Job' | 'Offline') => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const TechnicianAuthContext = createContext<TechnicianAuthContextType | undefined>(undefined);

export const TechnicianAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [technician, setTechnician] = useState<Technician | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('mtap_technician_token'));
  const [loading, setLoading] = useState<boolean>(true);

  const fetchProfile = async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await api.getTechnicianProfile();
      setTechnician(data);
    } catch (err) {
      console.error('Technician auth check failed:', err);
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [token]);

  const login = async (identifier: string, pass: string) => {
    const res = await api.technicianLogin({ identifier, password: pass });
    localStorage.setItem('mtap_technician_token', res.token);
    setToken(res.token);
    setTechnician(res.technician);
  };

  const logout = () => {
    localStorage.removeItem('mtap_technician_token');
    setToken(null);
    setTechnician(null);
  };

  const updateAvailability = async (status: 'Available' | 'On Job' | 'Offline') => {
    await api.updateTechnicianAvailability(status);
    if (technician) {
      setTechnician({ ...technician, availabilityStatus: status });
    }
  };

  const refreshProfile = async () => {
    await fetchProfile();
  };

  return (
    <TechnicianAuthContext.Provider value={{
      technician,
      token,
      loading,
      login,
      logout,
      updateAvailability,
      refreshProfile
    }}>
      {children}
    </TechnicianAuthContext.Provider>
  );
};

export const useTechnicianAuth = () => {
  const context = useContext(TechnicianAuthContext);
  if (!context) {
    throw new Error('useTechnicianAuth must be used within a TechnicianAuthProvider');
  }
  return context;
};
