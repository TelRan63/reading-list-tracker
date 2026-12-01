// Mongoose schema for one entry in the shared reading list (data-model.md "Entity: Book").
// The schema is the last guard for stored data; business rules and their messages live in
// services/book-rules.ts (research R4).
import { BOOK_STATUSES, type BookStatus } from '@reading-list/shared';
import { model, Schema, type HydratedDocument } from 'mongoose';

export const TITLE_MAX_LENGTH = 200;
export const AUTHOR_MAX_LENGTH = 100;

/** Stored fields of a book. Declared explicitly: type inference from the schema is lost
 * when `enum` is a readonly tuple. */
export interface BookFields {
  title: string;
  author: string;
  status: BookStatus;
  createdAt: Date;
  updatedAt: Date;
}

const bookSchema = new Schema<BookFields>(
  {
    title: { type: String, required: true, trim: true, maxlength: TITLE_MAX_LENGTH },
    author: { type: String, required: true, trim: true, maxlength: AUTHOR_MAX_LENGTH },
    status: { type: String, required: true, enum: [...BOOK_STATUSES], default: 'want_to_read' },
  },
  {
    collection: 'books',
    timestamps: true,
    strict: 'throw',
    versionKey: false,
    toJSON: {
      transform: (_doc, ret) => {
        const { _id, ...rest } = ret;
        return { id: String(_id), ...rest };
      },
    },
  },
);

export type BookDocument = HydratedDocument<BookFields>;

export const BookModel = model<BookFields>('Book', bookSchema);
