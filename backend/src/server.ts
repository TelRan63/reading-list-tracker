// Starts and stops the backend: database connection first, then the HTTP server.
import type { Server } from 'node:http';
import { createApp } from './app.ts';
import type { Env } from './config/env.ts';
import { connectToDatabase, disconnectFromDatabase } from './db/connect.ts';

let current: Server | undefined;

export async function startServer(env: Env): Promise<Server> {
  await connectToDatabase(env.mongodbUri);
  const app = createApp();

  current = await new Promise<Server>((resolve, reject) => {
    const server = app.listen(env.port, (error?: Error) => {
      if (error) reject(error);
      else resolve(server);
    });
  });

  const address = current.address();
  const port = typeof address === 'object' && address ? address.port : env.port;
  console.log(`Backend listening on http://localhost:${port}`);
  return current;
}

export async function stopServer(): Promise<void> {
  const server = current;
  current = undefined;
  if (server) {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  await disconnectFromDatabase();
}
