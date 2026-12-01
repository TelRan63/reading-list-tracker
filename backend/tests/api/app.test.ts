import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.ts';

// These requests are rejected by the contract validator before any route runs, so no database
// is needed here.
const app = createApp();

function expectErrorResponse(body: unknown, code: string): void {
  expect(body).toMatchObject({ code, message: expect.any(String) });
  expect(
    Object.keys(body as object).every((key) => ['code', 'message', 'details'].includes(key)),
  ).toBe(true);
}

describe('createApp', () => {
  it('rejects a malformed JSON body with 400 VALIDATION_ERROR', async () => {
    const res = await request(app)
      .post('/api/books')
      .set('Content-Type', 'application/json')
      .send('{"title": ');

    expect(res.status).toBe(400);
    expectErrorResponse(res.body, 'VALIDATION_ERROR');
  });

  it('rejects an unknown field such as $where (constitution V)', async () => {
    const res = await request(app)
      .post('/api/books')
      .send({ title: 'X', author: 'Y', $where: '1' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Проверьте введённые данные.',
      details: [{ field: '$where', message: 'Недопустимое значение.' }],
    });
  });

  it('answers an unknown API address with 404 NOT_FOUND', async () => {
    const res = await request(app).get('/api/unknown');

    expect(res.status).toBe(404);
    expectErrorResponse(res.body, 'NOT_FOUND');
  });

  it('answers a method the contract does not define with 405 METHOD_NOT_ALLOWED', async () => {
    const res = await request(app).delete('/api/books');

    expect(res.status).toBe(405);
    expectErrorResponse(res.body, 'METHOD_NOT_ALLOWED');
  });

  it.each([
    ['POST', '/api/books'],
    ['PATCH', '/api/books/6743a1f2c9e77b0012a4d5e1'],
  ])('answers %s %s with a non-JSON body with 415 UNSUPPORTED_MEDIA_TYPE', async (method, path) => {
    const req = method === 'POST' ? request(app).post(path) : request(app).patch(path);
    const res = await req.set('Content-Type', 'text/plain').send('hello');

    expect(res.status).toBe(415);
    expectErrorResponse(res.body, 'UNSUPPORTED_MEDIA_TYPE');
  });
});
