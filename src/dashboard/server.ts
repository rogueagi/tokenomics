import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apiRoutes } from './api.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function startDashboard(port: number = 3847): Promise<void> {
  const app = express();

  app.use(express.json());
  app.use('/api', apiRoutes());

  // Try dist path first, then src path (for dev with tsx)
  const publicPaths = [
    path.join(__dirname, 'public'),
    path.join(__dirname, '..', '..', 'src', 'dashboard', 'public'),
  ];

  for (const p of publicPaths) {
    app.use(express.static(p));
  }

  // SPA fallback
  app.get('*', (_req, res) => {
    for (const p of publicPaths) {
      const indexPath = path.join(p, 'index.html');
      try {
        res.sendFile(indexPath);
        return;
      } catch {
        /* try next */
      }
    }
    res.status(404).send('Dashboard not found');
  });

  return new Promise((resolve) => {
    app.listen(port, () => {
      console.log(`Dashboard running at http://localhost:${port}`);
      resolve();
    });
  });
}
