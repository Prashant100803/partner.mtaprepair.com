// Public appointment availability (used by the slot picker in the storefront and the admin panel).
import { request } from '@shared/services/request';

export interface Slot {
  startTime: string;
  endTime: string;
  label: string;
  available: boolean;
  reason: string | null;
  fewLeft?: boolean;
}

export interface CalendarDay {
  date: string;
  availableSlots: number;
  closedReason: string | null;
  isAvailable: boolean;
}

export const availabilityApi = {
  calendar: (from?: string, days = 35) =>
    request<{ from: string; days: number; dates: CalendarDay[] }>(`/availability/calendar?days=${days}${from ? `&from=${from}` : ''}`, { auth: false }),
  daySlots: (date: string) => request<{ date: string; closedReason: string | null; slots: Slot[] }>(`/availability/day?date=${date}`, { auth: false })
};
