// Public entry point of @reading-list/shared. All API types come from the OpenAPI contract
// (packages/shared/openapi.yaml) through the generated file api-types.ts (research R3).
import type { components } from './api-types.ts';

export type { components, operations, paths } from './api-types.ts';

type Schemas = components['schemas'];

export type Book = Schemas['Book'];
export type BookId = Schemas['BookId'];
export type BookStatus = Schemas['BookStatus'];
export type BookList = Schemas['BookList'];
export type CreateBookRequest = Schemas['CreateBookRequest'];
export type UpdateBookStatusRequest = Schemas['UpdateBookStatusRequest'];
export type ErrorResponse = Schemas['ErrorResponse'];
export type ErrorDetail = Schemas['ErrorDetail'];
export type ErrorCode = ErrorResponse['code'];

/**
 * The fixed set of reading statuses (data-model.md "Value set: Reading Status"), in display
 * order. `satisfies` makes the compiler reject a value that is not in the contract enum.
 */
export const BOOK_STATUSES = [
  'want_to_read',
  'reading',
  'read',
] as const satisfies readonly BookStatus[];
