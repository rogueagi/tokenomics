import open from 'open';
import { startDashboard } from '../dashboard/server.js';

export async function dashboardCommand(options: { port?: number | string; open?: boolean }): Promise<void> {
  const port = Number(options.port) || 3847;
  await startDashboard(port);

  const url = `http://localhost:${port}`;
  if (options.open !== false) {
    await open(url);
  }

  console.log('Press Ctrl+C to stop the dashboard server.');
  // Keep process running
  await new Promise(() => {});
}
