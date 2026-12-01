// Pure business rules for a new book (data-model.md BR-1…BR-8). No HTTP and no database here,
// so the rules are unit-tested on their own (constitution I).
import { BOOK_STATUSES, type BookStatus, type ErrorDetail } from '@reading-list/shared';
import {
  MSG_AUTHOR_REQUIRED,
  MSG_AUTHOR_TOO_LONG,
  MSG_STATUS_INVALID,
  MSG_TITLE_REQUIRED,
  MSG_TITLE_TOO_LONG,
} from '../errors/messages.ts';
import { AUTHOR_MAX_LENGTH, TITLE_MAX_LENGTH } from '../models/book.model.ts';

export const DEFAULT_STATUS: BookStatus = 'want_to_read';

export interface NewBook {
  title: string;
  author: string;
  status: BookStatus;
}

export type CreateBookValidation =
  { ok: true; value: NewBook } | { ok: false; details: ErrorDetail[] };

interface TextRule {
  field: 'title' | 'author';
  maxLength: number;
  requiredMessage: string;
  tooLongMessage: string;
}

const TITLE_RULE: TextRule = {
  field: 'title',
  maxLength: TITLE_MAX_LENGTH,
  requiredMessage: MSG_TITLE_REQUIRED,
  tooLongMessage: MSG_TITLE_TOO_LONG,
};

const AUTHOR_RULE: TextRule = {
  field: 'author',
  maxLength: AUTHOR_MAX_LENGTH,
  requiredMessage: MSG_AUTHOR_REQUIRED,
  tooLongMessage: MSG_AUTHOR_TOO_LONG,
};

/** BR-1…BR-5: trims the text, then checks that it is not empty and not too long. */
function checkText(raw: unknown, rule: TextRule, details: ErrorDetail[]): string {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (text === '') {
    details.push({ field: rule.field, message: rule.requiredMessage });
  } else if (text.length > rule.maxLength) {
    details.push({ field: rule.field, message: rule.tooLongMessage });
  }
  return text;
}

export function isBookStatus(value: unknown): value is BookStatus {
  return (BOOK_STATUSES as readonly unknown[]).includes(value);
}

/** BR-7, BR-8: a missing status becomes the default; any other value must be a known code. */
function checkStatus(raw: unknown, details: ErrorDetail[]): BookStatus {
  if (raw === undefined) return DEFAULT_STATUS;
  if (isBookStatus(raw)) return raw;
  details.push({ field: 'status', message: MSG_STATUS_INVALID });
  return DEFAULT_STATUS;
}

/** Applies BR-1…BR-8 and reports all field errors together (BR-6). */
export function validateCreateBook(input: Record<string, unknown>): CreateBookValidation {
  const details: ErrorDetail[] = [];
  const title = checkText(input.title, TITLE_RULE, details);
  const author = checkText(input.author, AUTHOR_RULE, details);
  const status = checkStatus(input.status, details);

  return details.length > 0
    ? { ok: false, details }
    : { ok: true, value: { title, author, status } };
}
