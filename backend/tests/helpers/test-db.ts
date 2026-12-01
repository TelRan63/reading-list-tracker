// Gives a test file its own isolated in-memory MongoDB (constitution: tests never use shared
// data). Import it once at the top of a test file: it registers the lifecycle hooks.
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { connectToDatabase, disconnectFromDatabase } from '../../src/db/connect.ts';

let server: MongoMemoryServer | undefined;

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  await connectToDatabase(server.getUri());
});

afterEach(async () => {
  // Clear data through the models only; the native driver is not used (constitution V).
  await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
});

afterAll(async () => {
  await disconnectFromDatabase();
  await server?.stop();
});
