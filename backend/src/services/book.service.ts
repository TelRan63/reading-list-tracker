// Book use cases. The only module that works with BookModel; routes call these functions.
import type { Book, BookStatus, CreateBookRequest } from '@reading-list/shared';
import { AppError } from '../errors/app-error.ts';
import { MSG_VALIDATION } from '../errors/messages.ts';
import { BookModel, type BookDocument } from '../models/book.model.ts';
import { validateCreateBook } from './book-rules.ts';

/** BR-9: newest first; books with the same createdAt are ordered by id, newest first. */
const NEWEST_FIRST = { createdAt: -1, _id: -1 } as const;

/** Converts a stored document to the contract's Book shape (dates as ISO strings). */
function toBook(doc: BookDocument): Book {
  return {
    id: String(doc._id),
    title: doc.title,
    author: doc.author,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function createBook(input: CreateBookRequest): Promise<Book> {
  const result = validateCreateBook({ ...input });
  if (!result.ok) {
    throw new AppError('VALIDATION_ERROR', 400, MSG_VALIDATION, result.details);
  }
  return toBook(await BookModel.create(result.value));
}

export interface BookFilter {
  status?: BookStatus;
}

/** BR-9, BR-10: newest first; with a status, only books with that status. */
export async function listBooks(filter: BookFilter = {}): Promise<Book[]> {
  // The status is already checked against the contract enum by the request validator; the filter
  // is built from that value only, never from the raw query object (constitution V).
  const query = filter.status ? { status: filter.status } : {};
  const docs = await BookModel.find(query).sort(NEWEST_FIRST);
  return docs.map(toBook);
}
