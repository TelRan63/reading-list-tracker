// Reads and checks the environment variables the backend needs (constitution V: connection
// settings come from the environment). Loading a .env file is done by the entry point, not here.

export interface Env {
  mongodbUri: string;
  port: number;
}

export type EnvSource = Record<string, string | undefined>;

const DEFAULT_PORT = 3000;
const MAX_PORT = 65_535;

export function readEnv(source: EnvSource): Env {
  const mongodbUri = source.MONGODB_URI?.trim();
  if (!mongodbUri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env and set it.');
  }

  return { mongodbUri, port: readPort(source.PORT) };
}

function readPort(value: string | undefined): number {
  if (value === undefined || value.trim() === '') {
    return DEFAULT_PORT;
  }
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > MAX_PORT) {
    throw new Error(`PORT must be an integer from 1 to ${MAX_PORT}, got "${value}".`);
  }
  return port;
}
