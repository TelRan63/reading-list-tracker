// Mongoose schema for one entry in the shared reading list (data-model.md "Entity: Book").
// The schema is the last guard for stored data; business rules and their messages live in
// services/book-rules.ts (research R4).
import { BOOK_STATUSES } from '@reading-list/shared';
import { model, Schema, type InferSchemaType } from 'mongoose';

export const TITLE_MAX_LENGTH = 200;
export const AUTHOR_MAX_LENGTH = 100;

const bookSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: TITLE_MAX_LENGTH },
    author: { type: String, required: true, trim: true, maxlength: AUTHOR_MAX_LENGTH },
    status: { type: String, required: true, enum: BOOK_STATUSES, default: 'want_to_read' },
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

export type BookDocument = InferSchemaType<typeof bookSchema>;

export const BookModel = model('Book', bookSchema);
