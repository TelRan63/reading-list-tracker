// Client-side rules for the add-book form: the same rules and texts as the backend
// (data-model.md BR-1…BR-7 and "Messages"), for instant feedback. The backend stays the
// authority (research R4).
import type { BookStatus, CreateBookRequest } from '@reading-list/shared';

export interface BookDraft {
  title: string;
  author: string;
  status: BookStatus;
}

export type BookField = keyof BookDraft;
export type FieldErrors = Partial<Record<BookField, string>>;

export const EMPTY_DRAFT: BookDraft = { title: '', author: '', status: 'want_to_read' };

export const MSG_TITLE_REQUIRED = 'Укажите название книги.';
export const MSG_TITLE_TOO_LONG = 'Название книги не может быть длиннее 200 символов.';
export const MSG_AUTHOR_REQUIRED = 'Укажите автора книги.';
export const MSG_AUTHOR_TOO_LONG = 'Имя автора не может быть длиннее 100 символов.';

const TITLE_MAX_LENGTH = 200;
const AUTHOR_MAX_LENGTH = 100;

function checkText(value: string, maxLength: number, required: string, tooLong: string) {
  const text = value.trim();
  if (text === '') return required;
  if (text.length > maxLength) return tooLong;
  return undefined;
}

/** Returns one message per invalid field; an empty object means the draft is valid. */
export function validateBookForm(draft: BookDraft): FieldErrors {
  const errors: FieldErrors = {};
  const title = checkText(draft.title, TITLE_MAX_LENGTH, MSG_TITLE_REQUIRED, MSG_TITLE_TOO_LONG);
  const author = checkText(
    draft.author,
    AUTHOR_MAX_LENGTH,
    MSG_AUTHOR_REQUIRED,
    MSG_AUTHOR_TOO_LONG,
  );
  if (title) errors.title = title;
  if (author) errors.author = author;
  return errors;
}

export function hasFieldErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function toCreateBookRequest(draft: BookDraft): CreateBookRequest {
  return { title: draft.title.trim(), author: draft.author.trim(), status: draft.status };
}
