import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { appConfig } from './shared/vite.base';

export default defineConfig({
  plugins: [react()],
  ...appConfig(__dirname, 'partner', 5175)
});
