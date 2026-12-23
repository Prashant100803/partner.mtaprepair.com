// Public catalogue reads used by both the storefront and the admin panel.
import { Brand, DeviceModel, RepairService, ModelServicePricing, WebsiteSettings } from '@shared/types';
import { API_BASE } from '@shared/config/runtime';

export const catalogApi = {
  // Public - Settings
  getSettings: async (): Promise<WebsiteSettings> => {
    const res = await fetch(`${API_BASE}/settings`);
    if (!res.ok) throw new Error('Failed to load settings');
    return res.json();
  },

  // Public - Brands
  getBrands: async (all = false): Promise<Brand[]> => {
    const res = await fetch(`${API_BASE}/brands${all ? '?all=true' : ''}`);
    if (!res.ok) throw new Error('Failed to load brands');
    return res.json();
  },

  getAllModels: async (search = '', brandId = ''): Promise<DeviceModel[]> => {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (brandId) params.append('brandId', brandId);
    const res = await fetch(`${API_BASE}/models?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to load models');
    return res.json();
  },

  // Public - Services
  getServices: async (all = false): Promise<RepairService[]> => {
    const res = await fetch(`${API_BASE}/services${all ? '?all=true' : ''}`);
    if (!res.ok) throw new Error('Failed to load services');
    return res.json();
  },

  // Public - Pricing for Model
  getModelPricing: async (modelId: string): Promise<{ model: DeviceModel; services: ModelServicePricing[] }> => {
    const res = await fetch(`${API_BASE}/pricing/model/${modelId}`);
    if (!res.ok) throw new Error('Failed to load model pricing');
    return res.json();
  }
};
