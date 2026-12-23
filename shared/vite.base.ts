// Common Vite setup of the three apps (client = storefront, admin, partner).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sharedDir = path.dirname(fileURLToPath(import.meta.url));
const API = process.env.DEV_API_URL || 'http://localhost:5000';

export function appConfig(appDir: string, name: 'storefront' | 'admin' | 'partner', port: number) {
  const pkg = JSON.parse(fs.readFileSync(path.join(appDir, 'package.json'), 'utf8'));
  return {
    define: { __MTAP_APP__: JSON.stringify(name) },
    resolve: {
      alias: { '@shared': path.join(sharedDir, 'src') },
      // Code in shared/ uses the packages installed in the app that includes it
      dedupe: Object.keys(pkg.dependencies)
    },
    server: {
      port,
      strictPort: true, // the apps link to each other by port in development
      fs: { allow: [appDir, sharedDir] },
      proxy: {
        '/api': { target: API, changeOrigin: true },
        '/uploads': { target: API, changeOrigin: true },
        // Real-time updates (live tracking, booking status, notifications)
        '/socket.io': { target: API, ws: true, changeOrigin: true }
      }
    }
  };
}
