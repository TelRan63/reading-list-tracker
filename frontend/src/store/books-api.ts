// RTK Query API for the books resource (research R6). Types come from the contract.
// Mutations invalidate the "Book" tag so the list is loaded again after each change (FR-013).
// There are no optimistic updates: the list shows only data the server confirmed (FR-014).
import type {
  Book,
  BookList,
  BookStatus,
  CreateBookRequest,
  UpdateBookStatusRequest,
} from '@reading-list/shared';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const booksApi = createApi({
  reducerPath: 'booksApi',
  // An absolute URL on the page's own origin: the browser (through the Vite proxy in development)
  // and Node's fetch in tests both accept it, while Node rejects a relative "/api".
  baseQuery: fetchBaseQuery({ baseUrl: new URL('/api', globalThis.location.origin).href }),
  tagTypes: ['Book'],
  endpoints: (build) => ({
    /** All books, or only books with the given status (BR-10). */
    listBooks: build.query<BookList, BookStatus | undefined>({
      query: (status) => (status ? { url: '/books', params: { status } } : '/books'),
      providesTags: ['Book'],
    }),
    createBook: build.mutation<Book, CreateBookRequest>({
      query: (body) => ({ url: '/books', method: 'POST', body }),
      invalidatesTags: ['Book'],
    }),
    /** Changes only the status (BR-12). The list shows the new status after it loads again. */
    updateBookStatus: build.mutation<Book, { id: string } & UpdateBookStatusRequest>({
      query: ({ id, status }) => ({
        url: `/books/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body: { status } satisfies UpdateBookStatusRequest,
      }),
      invalidatesTags: ['Book'],
    }),
  }),
});

export const { useListBooksQuery, useCreateBookMutation, useUpdateBookStatusMutation } = booksApi;
