import React from 'react';
import { mount } from '@shared/mount';
import { loadSites, siteUrl } from '@shared/config/runtime';
import { TechnicianApp } from './components/TechnicianApp';

// The addresses of the other sites are embedded in the page, or fetched first on a static host
loadSites().then(() => mount(<TechnicianApp onBackToHome={() => { window.location.href = siteUrl('storefront'); }} />));
