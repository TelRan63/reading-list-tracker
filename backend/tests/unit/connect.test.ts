import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { connectToDatabase, disconnectFromDatabase } from '../../src/db/connect.ts';

let server: MongoMemoryServer;

beforeAll(async () => {
  server = await MongoMemoryServer.create();
});

afterAll(async () => {
  await disconnectFromDatabase();
  await server.stop();
});

describe('connectToDatabase', () => {
  it('connects with sanitizeFilter and strictQuery turned on', async () => {
    await connectToDatabase(server.getUri());

    expect(mongoose.get('sanitizeFilter')).toBe(true);
    expect(mongoose.get('strictQuery')).toBe(true);
    expect(mongoose.connection.readyState).toBe(mongoose.ConnectionStates.connected);
  });

  it('disconnects', async () => {
    await disconnectFromDatabase();

    expect(mongoose.connection.readyState).toBe(mongoose.ConnectionStates.disconnected);
  });
});
