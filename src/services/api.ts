// Partner (technician) app API calls (technician sign-in token).
import { Booking } from '@shared/types';
import { API_BASE } from '@shared/config/runtime';
import { readJson } from '@shared/services/http';

const getTechnicianHeaders = () => {
  const token = localStorage.getItem('mtap_technician_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

export const api = {
  // -------------------------------------------------------------
  // TECHNICIAN INTERFACE API
  // -------------------------------------------------------------
  technicianLogin: async (credentials: { identifier: string; password: string }) => {
    const res = await fetch(`${API_BASE}/technician/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.message || 'Login failed');
    return data;
  },

  getTechnicianProfile: async () => {
    const res = await fetch(`${API_BASE}/technician/profile`, {
      headers: getTechnicianHeaders()
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.message || 'Failed to fetch technician profile');
    return data;
  },

  updateTechnicianAvailability: async (status: 'Available' | 'On Job' | 'Offline') => {
    const res = await fetch(`${API_BASE}/technician/availability`, {
      method: 'PUT',
      headers: getTechnicianHeaders(),
      body: JSON.stringify({ status })
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.message || 'Failed to update status');
    return data;
  },

  getTechnicianBookings: async (): Promise<Booking[]> => {
    const res = await fetch(`${API_BASE}/technician/bookings`, {
      headers: getTechnicianHeaders()
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.message || 'Failed to load technician jobs');
    return data;
  },

  getTechnicianBooking: async (bookingId: string): Promise<Booking> => {
    const res = await fetch(`${API_BASE}/technician/bookings/${bookingId}`, {
      headers: getTechnicianHeaders()
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.message || 'Failed to load booking');
    return data;
  },

  technicianAction: async (bookingId: string, actionEndpoint: string, payload: any = {}) => {
    const res = await fetch(`${API_BASE}/technician/bookings/${bookingId}/${actionEndpoint}`, {
      method: 'POST',
      headers: getTechnicianHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.message || `Action ${actionEndpoint} failed`);
    return data;
  },

  postGpsLocation: async (telemetry: { bookingId?: string; latitude: number; longitude: number; accuracy?: number; speed?: number; heading?: number }) => {
    const res = await fetch(`${API_BASE}/tracking/location`, {
      method: 'POST',
      headers: getTechnicianHeaders(),
      body: JSON.stringify(telemetry)
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.message || 'Failed to send GPS telemetry');
    return data;
  }
};
