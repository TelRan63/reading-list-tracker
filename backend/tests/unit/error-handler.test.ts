import express from 'express';
import { error as validatorError } from 'express-openapi-validator';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../../src/errors/app-error.ts';
import { errorHandler } from '../../src/errors/error-handler.ts';

// Texts from data-model.md "Messages". Literal strings on purpose, so a typo in the code fails.
const MSG = {
  validation: 'Проверьте введённые данные.',
  titleRequired: 'Укажите название книги.',
  titleTooLong: 'Название книги не может быть длиннее 200 символов.',
  authorRequired: 'Укажите автора книги.',
  authorTooLong: 'Имя автора не может быть длиннее 100 символов.',
  statusInvalid: 'Выберите статус из списка.',
  valueInvalid: 'Недопустимое значение.',
  bookNotFound: 'Книга не найдена.',
  notFound: 'Адрес не найден.',
  methodNotAllowed: 'Этот метод не поддерживается.',
  unsupportedMediaType: 'Отправьте данные в формате JSON.',
  internal: 'Что-то пошло не так. Попробуйте ещё раз.',
};

/** Sends a request through a tiny app whose only route throws `thrown`. */
async function respondTo(thrown: unknown) {
  const app = express();
  app.get('/boom', () => {
    throw thrown;
  });
  app.use(errorHandler);
  return request(app).get('/boom');
}

function badRequest(errors: { path: string; message: string; errorCode?: string }[]) {
  return new validatorError.BadRequest({ path: '/api/books', message: 'bad request', errors });
}

describe('errorHandler', () => {
  it('sends an AppError with its status, code, and message', async () => {
    const res = await respondTo(new AppError('BOOK_NOT_FOUND', 404, MSG.bookNotFound));

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ code: 'BOOK_NOT_FOUND', message: MSG.bookNotFound });
  });

  it('includes details from an AppError', async () => {
    const details = [{ field: 'title', message: MSG.titleRequired }];
    const res = await respondTo(new AppError('VALIDATION_ERROR', 400, MSG.validation, details));

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'VALIDATION_ERROR', message: MSG.validation, details });
  });

  it.each([
    ['/body/title', 'required.openapi.validation', 'title', MSG.titleRequired],
    ['/body/title', 'type.openapi.validation', 'title', MSG.titleRequired],
    ['/body/title', 'maxLength.openapi.validation', 'title', MSG.titleTooLong],
    ['/body/author', 'required.openapi.validation', 'author', MSG.authorRequired],
    ['/body/author', 'maxLength.openapi.validation', 'author', MSG.authorTooLong],
    ['/body/status', 'enum.openapi.validation', 'status', MSG.statusInvalid],
    ['/query/status', 'type.openapi.validation', 'status', MSG.statusInvalid],
    ['/params/id', 'pattern.openapi.validation', 'id', MSG.valueInvalid],
    ['/body/$where', 'additionalProperties.openapi.validation', '$where', MSG.valueInvalid],
    // A known field name that is not allowed in this request (PATCH with title) is an unknown field.
    ['/body/title', 'additionalProperties.openapi.validation', 'title', MSG.valueInvalid],
    ['/query/foo', undefined, 'foo', MSG.valueInvalid],
  ])(
    'maps a validator error at %s (%s) to field %s with a Russian message',
    async (path, errorCode, field, message) => {
      const res = await respondTo(
        badRequest([{ path, message: 'English validator text', errorCode }]),
      );

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        code: 'VALIDATION_ERROR',
        message: MSG.validation,
        details: [{ field, message }],
      });
    },
  );

  it('reports every validator error and never the English validator text', async () => {
    const res = await respondTo(
      badRequest([
        { path: '/body/title', message: 'must be string', errorCode: 'type.openapi.validation' },
        {
          path: '/body/status',
          message: 'must be equal to one of',
          errorCode: 'enum.openapi.validation',
        },
      ]),
    );

    expect(res.body.details).toEqual([
      { field: 'title', message: MSG.titleRequired },
      { field: 'status', message: MSG.statusInvalid },
    ]);
    expect(JSON.stringify(res.body)).not.toMatch(/must|request\//);
  });

  it.each([
    [
      new validatorError.NotFound({ path: '/api/unknown', message: 'not found' }),
      404,
      'NOT_FOUND',
      MSG.notFound,
    ],
    [
      new validatorError.MethodNotAllowed({
        path: '/api/books',
        message: 'DELETE method not allowed',
      }),
      405,
      'METHOD_NOT_ALLOWED',
      MSG.methodNotAllowed,
    ],
    [
      new validatorError.UnsupportedMediaType({
        path: '/api/books',
        message: 'unsupported media type text/plain',
      }),
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      MSG.unsupportedMediaType,
    ],
  ])('maps a validator %o to %i %s', async (thrown, status, code, message) => {
    const res = await respondTo(thrown);

    expect(res.status).toBe(status);
    expect(res.body).toEqual({ code, message });
  });

  it.each([
    ['malformed JSON', 'entity.parse.failed', 400],
    ['a body that is too large', 'entity.too.large', 413],
  ])('maps a body parser error (%s) to 400 VALIDATION_ERROR', async (_label, type, status) => {
    const parserError = Object.assign(new SyntaxError('Unexpected token'), { type, status });
    const res = await respondTo(parserError);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'VALIDATION_ERROR', message: MSG.validation });
  });

  it('hides any other error behind a 500 INTERNAL_ERROR without internal details', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const cause = new Error('connection string mongodb://secret@host failed');
    const res = await respondTo(cause);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ code: 'INTERNAL_ERROR', message: MSG.internal });
    expect(log).toHaveBeenCalledWith(cause);
    log.mockRestore();
  });
});
