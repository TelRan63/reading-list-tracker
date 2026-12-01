import { describe, expect, it } from 'vitest';
import { readEnv } from '../../src/config/env.ts';

const URI = 'mongodb://localhost:27017/reading-list';

describe('readEnv', () => {
  it('returns the MongoDB URI and the port', () => {
    expect(readEnv({ MONGODB_URI: URI, PORT: '4000' })).toEqual({ mongodbUri: URI, port: 4000 });
  });

  it('uses port 3000 when PORT is not set', () => {
    expect(readEnv({ MONGODB_URI: URI })).toEqual({ mongodbUri: URI, port: 3000 });
  });

  it.each([undefined, '', '   '])('throws when MONGODB_URI is %j', (value) => {
    expect(() => readEnv({ MONGODB_URI: value })).toThrow(/MONGODB_URI/);
  });

  it.each(['abc', '0', '-1', '3.5', '70000'])('throws when PORT is %j', (value) => {
    expect(() => readEnv({ MONGODB_URI: URI, PORT: value })).toThrow(/PORT/);
  });
});
