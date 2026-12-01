// Entry point for `npm run dev`: loads .env, checks the environment, and starts the server.
import { config as loadDotenv } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { readEnv } from './config/env.ts';
import { startServer, stopServer } from './server.ts';

async function shutdown(): Promise<void> {
  await stopServer();
  process.exit(0);
}

// The .env file lives at the repository root (see quickstart.md), not in backend/.
loadDotenv({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

try {
  await startServer(readEnv(process.env));
  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());
} catch (error) {
  console.error(error);
  process.exit(1);
}
