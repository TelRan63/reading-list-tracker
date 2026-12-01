// The only place that opens or closes the MongoDB connection. All data access goes through
// Mongoose models (constitution V).
import mongoose from 'mongoose';

export async function connectToDatabase(uri: string): Promise<void> {
  // Second guard against NoSQL injection: query filters built from untrusted objects cannot
  // contain operators such as $ne or $where (plan Constitution Check V).
  mongoose.set('sanitizeFilter', true);
  // Filter fields that are not in the schema are removed from queries instead of being sent.
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
}

export async function disconnectFromDatabase(): Promise<void> {
  await mongoose.disconnect();
}
