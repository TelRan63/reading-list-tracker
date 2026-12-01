// Turns every error into the contract's ErrorResponse (constitution III: one error format).
// Validator messages are English and technical, so they are replaced with the Russian texts
// from data-model.md "Messages"; internal details never reach the client.
import type { ErrorDetail, ErrorResponse } from '@reading-list/shared';
import type { ErrorRequestHandler } from 'express';
import { error as validatorError } from 'express-openapi-validator';
import { AppError } from './app-error.ts';
import {
  MSG_AUTHOR_REQUIRED,
  MSG_AUTHOR_TOO_LONG,
  MSG_INTERNAL_ERROR,
  MSG_METHOD_NOT_ALLOWED,
  MSG_NOT_FOUND,
  MSG_STATUS_INVALID,
  MSG_TITLE_REQUIRED,
  MSG_TITLE_TOO_LONG,
  MSG_UNSUPPORTED_MEDIA_TYPE,
  MSG_VALIDATION,
  MSG_VALUE_INVALID,
} from './messages.ts';

interface ValidatorErrorItem {
  path: string;
  errorCode?: string;
}

const REQUEST_LOCATIONS = new Set(['body', 'query', 'params', 'headers']);

/** `/body/title` → `title`; anything without a known location prefix is kept as is. */
function fieldFromPath(path: string): string {
  const [, location, ...rest] = path.split('/');
  return location && REQUEST_LOCATIONS.has(location) && rest.length > 0 ? rest.join('.') : path;
}

function messageFor(field: string, errorCode: string | undefined): string {
  // A field that this request does not allow is an unknown field, even if its name is a known
  // field elsewhere (for example, title in PATCH /books/{id}).
  if (errorCode?.startsWith('additionalProperties')) return MSG_VALUE_INVALID;
  const tooLong = errorCode?.startsWith('maxLength') ?? false;
  switch (field) {
    case 'title':
      return tooLong ? MSG_TITLE_TOO_LONG : MSG_TITLE_REQUIRED;
    case 'author':
      return tooLong ? MSG_AUTHOR_TOO_LONG : MSG_AUTHOR_REQUIRED;
    case 'status':
      return MSG_STATUS_INVALID;
    default:
      return MSG_VALUE_INVALID;
  }
}

function toDetails(items: ValidatorErrorItem[] | undefined): ErrorDetail[] {
  return (items ?? []).map((item) => {
    const field = fieldFromPath(item.path);
    return { field, message: messageFor(field, item.errorCode) };
  });
}

/** Errors from express.json(), for example malformed JSON or a body that is too large. */
function isBodyParserError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const { type, status } = err as { type?: unknown; status?: unknown };
  return (
    typeof type === 'string' &&
    type.startsWith('entity.') &&
    typeof status === 'number' &&
    status >= 400 &&
    status < 500
  );
}

function toStatusAndBody(err: unknown): [number, ErrorResponse] {
  if (err instanceof AppError) {
    return [err.status, err.toResponse()];
  }
  if (err instanceof validatorError.BadRequest) {
    const details = toDetails(err.errors);
    const body: ErrorResponse = { code: 'VALIDATION_ERROR', message: MSG_VALIDATION };
    return [400, details.length > 0 ? { ...body, details } : body];
  }
  if (err instanceof validatorError.NotFound) {
    return [404, { code: 'NOT_FOUND', message: MSG_NOT_FOUND }];
  }
  if (err instanceof validatorError.MethodNotAllowed) {
    return [405, { code: 'METHOD_NOT_ALLOWED', message: MSG_METHOD_NOT_ALLOWED }];
  }
  if (err instanceof validatorError.UnsupportedMediaType) {
    return [415, { code: 'UNSUPPORTED_MEDIA_TYPE', message: MSG_UNSUPPORTED_MEDIA_TYPE }];
  }
  if (isBodyParserError(err)) {
    return [400, { code: 'VALIDATION_ERROR', message: MSG_VALIDATION }];
  }
  return [500, { code: 'INTERNAL_ERROR', message: MSG_INTERNAL_ERROR }];
}

export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  const [status, body] = toStatusAndBody(err);
  if (status === 500) {
    // Log the real cause on the server only; the client gets the generic message.
    console.error(err);
  }
  res.status(status).json(body);
};
