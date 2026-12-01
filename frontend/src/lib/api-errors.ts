// Messages for failed saves (FR-014). Also turns a failed save into what the add-book form shows:
// field messages from a VALIDATION_ERROR response, or one general message for anything else
// (FR-014, FR-018).
import type { ErrorResponse } from '@reading-list/shared';
import type { BookField, FieldErrors } from './book-form.ts';

export const MSG_SAVE_FAILED = 'Не удалось сохранить книгу. Попробуйте ещё раз.';
export const MSG_STATUS_CHANGE_FAILED = 'Не удалось изменить статус. Попробуйте ещё раз.';

export interface FormErrors {
  fieldErrors: FieldErrors;
  generalError: string | null;
}

const FORM_FIELDS: readonly string[] = ['title', 'author', 'status'] satisfies BookField[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Narrows an RTK Query error ({ status, data }) to a contract ErrorResponse, if it is one.
 * Only `code` and `message` are checked here; `details` is checked item by item by the caller.
 */
function errorResponseOf(error: unknown): ErrorResponse | null {
  if (!isRecord(error) || !isRecord(error.data)) return null;
  const { code, message } = error.data;
  if (typeof code !== 'string' || typeof message !== 'string') return null;
  return error.data as unknown as ErrorResponse;
}

export function toFormErrors(error: unknown): FormErrors {
  const response = errorResponseOf(error);
  const fieldErrors: FieldErrors = {};
  if (response?.code === 'VALIDATION_ERROR' && Array.isArray(response.details)) {
    for (const detail of response.details) {
      if (isRecord(detail) && FORM_FIELDS.includes(detail.field)) {
        fieldErrors[detail.field as BookField] = detail.message;
      }
    }
  }
  const hasFieldMessages = Object.keys(fieldErrors).length > 0;
  return { fieldErrors, generalError: hasFieldMessages ? null : MSG_SAVE_FAILED };
}
