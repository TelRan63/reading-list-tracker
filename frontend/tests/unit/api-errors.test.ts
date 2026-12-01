import { describe, expect, it } from 'vitest';
import { MSG_SAVE_FAILED, toFormErrors } from '../../src/lib/api-errors.ts';

describe('toFormErrors', () => {
  it('maps VALIDATION_ERROR details to field errors', () => {
    const error = {
      status: 400,
      data: {
        code: 'VALIDATION_ERROR',
        message: 'Проверьте введённые данные.',
        details: [
          { field: 'title', message: 'Укажите название книги.' },
          { field: 'status', message: 'Выберите статус из списка.' },
          { field: '$where', message: 'Недопустимое значение.' },
        ],
      },
    };

    expect(toFormErrors(error)).toEqual({
      fieldErrors: { title: 'Укажите название книги.', status: 'Выберите статус из списка.' },
      generalError: null,
    });
  });

  it('uses the general message when no detail is about a form field', () => {
    const error = {
      status: 400,
      data: {
        code: 'VALIDATION_ERROR',
        message: 'x',
        details: [{ field: '$where', message: 'y' }],
      },
    };

    expect(toFormErrors(error)).toEqual({ fieldErrors: {}, generalError: MSG_SAVE_FAILED });
  });

  it.each([
    ['a 500 response', { status: 500, data: { code: 'INTERNAL_ERROR', message: 'x' } }],
    ['a network error', { status: 'FETCH_ERROR', error: 'TypeError: Failed to fetch' }],
    [
      'a response that is not JSON',
      { status: 'PARSING_ERROR', originalStatus: 502, data: '<html>', error: 'x' },
    ],
    ['an unknown value', new Error('boom')],
    ['undefined', undefined],
  ])('returns the general message for %s', (_label, error) => {
    expect(toFormErrors(error)).toEqual({ fieldErrors: {}, generalError: MSG_SAVE_FAILED });
  });

  it('has the agreed general message text', () => {
    expect(MSG_SAVE_FAILED).toBe('Не удалось сохранить книгу. Попробуйте ещё раз.');
  });
});
