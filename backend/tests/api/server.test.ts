import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { startServer, stopServer } from '../../src/server.ts';

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
});

afterAll(async () => {
  await mongo.stop();
  vi.restoreAllMocks();
});

describe('startServer and stopServer', () => {
  it('starts an HTTP server connected to MongoDB, then stops both', async () => {
    const server = await startServer({ mongodbUri: mongo.getUri(), port: 0 });
    const { port } = server.address() as AddressInfo;

    expect(server.listening).toBe(true);
    expect(mongoose.connection.readyState).toBe(mongoose.ConnectionStates.connected);

    // The server answers with the full app stack (routes for books are added in user story 1).
    const res = await fetch(`http://127.0.0.1:${port}/api/unknown`);
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ code: 'NOT_FOUND' });

    await stopServer();

    expect(server.listening).toBe(false);
    expect(mongoose.connection.readyState).toBe(mongoose.ConnectionStates.disconnected);
  });
});
